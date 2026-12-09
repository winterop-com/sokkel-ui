/**
 * The small part of Lua the scene's scripts are written in, read and run in the page: numbers,
 * strings joined with `..`, `local` values, `print`, `if` with comparisons and `and`/`or`/`not`,
 * the `math` functions and a `function update(dt)` the scene calls on every frame while it plays.
 * A script moves its object through `self.position`, `self.rotation` and `self.scale`, each with
 * `x`, `y` and `z`, and reads `time`, the seconds since play began.
 */

/** A problem in a script, at its line. */
export class LuaError extends Error {
    constructor(
        message: string,
        readonly line: number,
    ) {
        super(message)
    }
}

type Token =
    | { kind: 'num'; value: number; line: number }
    | { kind: 'str'; value: string; line: number }
    | { kind: 'name' | 'op'; value: string; line: number }

const KEYWORDS = new Set(['local', 'function', 'end', 'if', 'then', 'else', 'elseif', 'and', 'or', 'not', 'true', 'false', 'nil', 'return'])

function tokenize(source: string): Token[] {
    const tokens: Token[] = []
    let line = 1
    let at = 0
    while (at < source.length) {
        const char = source[at] ?? ''
        if (char === '\n') {
            line += 1
            at += 1
        } else if (/\s/.test(char)) at += 1
        else if (source.startsWith('--', at)) {
            while (at < source.length && source[at] !== '\n') at += 1
        } else if (/[0-9]/.test(char) || (char === '.' && /[0-9]/.test(source[at + 1] ?? ''))) {
            const found = /^[0-9]*\.?[0-9]+(?:[eE][-+]?[0-9]+)?/.exec(source.slice(at))?.[0] ?? char
            tokens.push({ kind: 'num', value: Number(found), line })
            at += found.length
        } else if (/[A-Za-z_]/.test(char)) {
            const found = /^[A-Za-z_][A-Za-z0-9_]*/.exec(source.slice(at))?.[0] ?? char
            tokens.push({ kind: 'name', value: found, line })
            at += found.length
        } else if (char === '"' || char === "'") {
            const end = source.indexOf(char, at + 1)
            if (end < 0 || source.slice(at, end).includes('\n')) throw new LuaError('A string is not closed', line)
            tokens.push({ kind: 'str', value: source.slice(at + 1, end), line })
            at = end + 1
        } else {
            const two = source.slice(at, at + 2)
            const op = ['..', '==', '~=', '<=', '>='].includes(two) ? two : char
            if (!'+-*/%^()=.,<>'.includes(op[0] ?? '') && op.length === 1) throw new LuaError(`Unexpected "${char}"`, line)
            tokens.push({ kind: 'op', value: op, line })
            at += op.length
        }
    }
    return tokens
}

type Expr =
    | { kind: 'value'; value: Value }
    | { kind: 'path'; path: string[]; line: number }
    | { kind: 'call'; path: string[]; args: Expr[]; line: number }
    | { kind: 'binary'; op: string; left: Expr; right: Expr; line: number }
    | { kind: 'unary'; op: string; operand: Expr; line: number }

type Stmt =
    | { kind: 'local'; name: string; value: Expr; line: number }
    | { kind: 'set'; path: string[]; value: Expr; line: number }
    | { kind: 'call'; call: Expr; line: number }
    | { kind: 'function'; name: string; params: string[]; body: Stmt[]; line: number }
    | { kind: 'if'; branches: { test: Expr; body: Stmt[] }[]; otherwise: Stmt[]; line: number }

type Value = number | string | boolean | null

/** The binary operators, loosest first; `..` and `^` bind to the right. */
const LEVELS: string[][] = [['or'], ['and'], ['<', '>', '<=', '>=', '==', '~='], ['..'], ['+', '-'], ['*', '/', '%']]

class Parser {
    at = 0
    constructor(readonly tokens: Token[]) {}

    peek(): Token | undefined {
        return this.tokens[this.at]
    }
    line(): number {
        return this.peek()?.line ?? this.tokens.at(-1)?.line ?? 1
    }
    is(value: string): boolean {
        const token = this.peek()
        return token !== undefined && (token.kind === 'op' || token.kind === 'name') && token.value === value
    }
    expect(value: string): void {
        if (!this.is(value)) throw new LuaError(`Expected "${value}"${this.peek() === undefined ? ' before the end' : ''}`, this.line())
        this.at += 1
    }
    name(): string {
        const token = this.peek()
        if (token?.kind !== 'name' || KEYWORDS.has(token.value)) throw new LuaError('Expected a name', this.line())
        this.at += 1
        return token.value
    }

    block(ends: string[]): Stmt[] {
        const body: Stmt[] = []
        while (this.peek() !== undefined && !ends.some((end) => this.is(end))) body.push(this.statement())
        return body
    }

    statement(): Stmt {
        const line = this.line()
        if (this.is('local')) {
            this.at += 1
            const name = this.name()
            this.expect('=')
            return { kind: 'local', name, value: this.expression(), line }
        }
        if (this.is('function')) {
            this.at += 1
            const name = this.name()
            this.expect('(')
            const params: string[] = []
            while (!this.is(')')) {
                params.push(this.name())
                if (!this.is(')')) this.expect(',')
            }
            this.expect(')')
            const body = this.block(['end'])
            this.expect('end')
            return { kind: 'function', name, params, body, line }
        }
        if (this.is('if')) {
            this.at += 1
            const branches: { test: Expr; body: Stmt[] }[] = []
            let otherwise: Stmt[] = []
            const test = this.expression()
            this.expect('then')
            branches.push({ test, body: this.block(['elseif', 'else', 'end']) })
            while (this.is('elseif')) {
                this.at += 1
                const next = this.expression()
                this.expect('then')
                branches.push({ test: next, body: this.block(['elseif', 'else', 'end']) })
            }
            if (this.is('else')) {
                this.at += 1
                otherwise = this.block(['end'])
            }
            this.expect('end')
            return { kind: 'if', branches, otherwise, line }
        }
        const path = this.path()
        if (this.is('(')) return { kind: 'call', call: this.call(path, line), line }
        this.expect('=')
        return { kind: 'set', path, value: this.expression(), line }
    }

    path(): string[] {
        const path = [this.name()]
        while (this.is('.')) {
            this.at += 1
            path.push(this.name())
        }
        return path
    }

    call(path: string[], line: number): Expr {
        this.expect('(')
        const args: Expr[] = []
        while (!this.is(')')) {
            args.push(this.expression())
            if (!this.is(')')) this.expect(',')
        }
        this.expect(')')
        return { kind: 'call', path, args, line }
    }

    expression(level = 0): Expr {
        if (level === LEVELS.length) return this.unary()
        const ops = LEVELS[level] ?? []
        let left = this.expression(level + 1)
        while (ops.some((op) => this.is(op))) {
            const line = this.line()
            const op = this.peek()?.value as string
            this.at += 1
            // `..` binds to the right: the rest of the chain is its right side.
            const right = op === '..' ? this.expression(level) : this.expression(level + 1)
            left = { kind: 'binary', op, left, right, line }
        }
        return left
    }

    unary(): Expr {
        const line = this.line()
        if (this.is('-') || this.is('not')) {
            const op = this.peek()?.value as string
            this.at += 1
            return { kind: 'unary', op, operand: this.unary(), line }
        }
        const base = this.primary()
        if (this.is('^')) {
            this.at += 1
            return { kind: 'binary', op: '^', left: base, right: this.unary(), line }
        }
        return base
    }

    primary(): Expr {
        const token = this.peek()
        const line = this.line()
        if (token === undefined) throw new LuaError('Expected a value before the end', line)
        if (token.kind === 'num' || token.kind === 'str') {
            this.at += 1
            return { kind: 'value', value: token.value }
        }
        if (this.is('true') || this.is('false') || this.is('nil')) {
            this.at += 1
            return { kind: 'value', value: token.value === 'nil' ? null : token.value === 'true' }
        }
        if (this.is('(')) {
            this.at += 1
            const inner = this.expression()
            this.expect(')')
            return inner
        }
        const path = this.path()
        return this.is('(') ? this.call(path, line) : { kind: 'path', path, line }
    }
}

/** A script read into what it does, or the first problem in it. */
export interface Program {
    body: Stmt[]
}

export function parse(source: string): Program {
    const parser = new Parser(tokenize(source))
    const body = parser.block([])
    return { body }
}

/** Where a running script's object stands, as `self` shows it. */
export interface Pose {
    position: { x: number; y: number; z: number }
    rotation: { x: number; y: number; z: number }
    scale: { x: number; y: number; z: number }
}

const MATH: Record<string, (...args: number[]) => number> = {
    sin: Math.sin,
    cos: Math.cos,
    abs: Math.abs,
    floor: Math.floor,
    sqrt: Math.sqrt,
    min: Math.min,
    max: Math.max,
    rad: (degrees) => (degrees * Math.PI) / 180,
}

const text = (value: Value): string =>
    value === null
        ? 'nil'
        : typeof value === 'number'
          ? Number.isInteger(value)
              ? String(value)
              : String(Math.round(value * 1e6) / 1e6)
          : String(value)

const truthy = (value: Value) => value !== null && value !== false

/** One script running on one object: its own values, and its `update` if it has one. */
export class Run {
    private readonly locals = new Map<string, Value>()
    private readonly functions = new Map<string, Extract<Stmt, { kind: 'function' }>>()
    time = 0

    constructor(
        readonly program: Program,
        readonly self: Pose,
        readonly print: (line: string) => void,
    ) {}

    /** Runs the script's top: its values set, its prints said and its functions kept. */
    start(): void {
        this.exec(this.program.body, this.locals)
    }

    /** Calls `update(dt)`, when the script has one. */
    update(dt: number): void {
        const update = this.functions.get('update')
        if (update === undefined) return
        const scope = new Map<string, Value>(update.params.map((param, index) => [param, index === 0 ? dt : null]))
        this.exec(update.body, scope)
    }

    get hasUpdate(): boolean {
        return this.functions.has('update')
    }

    private exec(body: Stmt[], scope: Map<string, Value>): void {
        for (const stmt of body) {
            if (stmt.kind === 'local') scope.set(stmt.name, this.eval(stmt.value, scope))
            else if (stmt.kind === 'function') this.functions.set(stmt.name, stmt)
            else if (stmt.kind === 'call') this.eval(stmt.call, scope)
            else if (stmt.kind === 'if') {
                const branch = stmt.branches.find((one) => truthy(this.eval(one.test, scope)))
                this.exec(branch?.body ?? stmt.otherwise, scope)
            } else this.assign(stmt.path, this.eval(stmt.value, scope), scope, stmt.line)
        }
    }

    private assign(path: string[], value: Value, scope: Map<string, Value>, line: number): void {
        const [head, part, axis] = path
        if (path.length === 1 && head !== undefined) {
            if (scope.has(head)) scope.set(head, value)
            else if (this.locals.has(head)) this.locals.set(head, value)
            else throw new LuaError(`"${head}" is not declared: write local ${head} = ...`, line)
            return
        }
        if (
            head === 'self' &&
            path.length === 3 &&
            (part === 'position' || part === 'rotation' || part === 'scale') &&
            (axis === 'x' || axis === 'y' || axis === 'z')
        ) {
            if (typeof value !== 'number' || !Number.isFinite(value)) throw new LuaError(`self.${part}.${axis} takes a number`, line)
            this.self[part][axis] = value
            return
        }
        throw new LuaError(`Cannot set ${path.join('.')}`, line)
    }

    private read(path: string[], scope: Map<string, Value>, line: number): Value {
        const [head, part, axis] = path
        if (path.length === 1 && head !== undefined) {
            if (scope.has(head)) return scope.get(head) ?? null
            if (this.locals.has(head)) return this.locals.get(head) ?? null
            if (head === 'time') return this.time
            throw new LuaError(`"${head}" is not declared`, line)
        }
        if (head === 'math' && path.length === 2 && part === 'pi') return Math.PI
        if (
            head === 'self' &&
            path.length === 3 &&
            (part === 'position' || part === 'rotation' || part === 'scale') &&
            (axis === 'x' || axis === 'y' || axis === 'z')
        )
            return this.self[part][axis]
        throw new LuaError(`Cannot read ${path.join('.')}`, line)
    }

    private eval(expr: Expr, scope: Map<string, Value>): Value {
        switch (expr.kind) {
            case 'value':
                return expr.value
            case 'path':
                return this.read(expr.path, scope, expr.line)
            case 'call': {
                const args = expr.args.map((arg) => this.eval(arg, scope))
                const name = expr.path.join('.')
                if (name === 'print') {
                    this.print(args.map(text).join('\t'))
                    return null
                }
                if (name === 'tostring') return text(args[0] ?? null)
                const math = expr.path[0] === 'math' && expr.path.length === 2 ? MATH[expr.path[1] ?? ''] : undefined
                if (math !== undefined) return math(...args.map((arg) => this.number(arg, expr.line)))
                const own = expr.path.length === 1 ? this.functions.get(name) : undefined
                if (own !== undefined) {
                    this.exec(own.body, new Map(own.params.map((param, index) => [param, args[index] ?? null])))
                    return null
                }
                throw new LuaError(`There is no function ${name}`, expr.line)
            }
            case 'unary': {
                const value = this.eval(expr.operand, scope)
                return expr.op === 'not' ? !truthy(value) : -this.number(value, expr.line)
            }
            case 'binary': {
                if (expr.op === 'and') {
                    const left = this.eval(expr.left, scope)
                    return truthy(left) ? this.eval(expr.right, scope) : left
                }
                if (expr.op === 'or') {
                    const left = this.eval(expr.left, scope)
                    return truthy(left) ? left : this.eval(expr.right, scope)
                }
                const left = this.eval(expr.left, scope)
                const right = this.eval(expr.right, scope)
                if (expr.op === '..') return text(left) + text(right)
                if (expr.op === '==') return left === right
                if (expr.op === '~=') return left !== right
                const a = this.number(left, expr.line)
                const b = this.number(right, expr.line)
                switch (expr.op) {
                    case '+':
                        return a + b
                    case '-':
                        return a - b
                    case '*':
                        return a * b
                    case '/':
                        return a / b
                    case '%':
                        return a - Math.floor(a / b) * b
                    case '^':
                        return a ** b
                    case '<':
                        return a < b
                    case '>':
                        return a > b
                    case '<=':
                        return a <= b
                    default:
                        return a >= b
                }
            }
        }
    }

    private number(value: Value, line: number): number {
        if (typeof value === 'number') return value
        if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value)
        throw new LuaError(`Expected a number, found ${value === null ? 'nil' : typeof value}`, line)
    }
}

/** The first problem in a script, or none. */
export function problemOf(source: string): LuaError | undefined {
    try {
        parse(source)
        return undefined
    } catch (error) {
        return error instanceof LuaError ? error : new LuaError(String(error), 1)
    }
}

/** The number a top-level `local <name> = <number>` sets, for the chat to read and change. */
export function localNumber(source: string, name: string): number | undefined {
    const found = new RegExp(`^local\\s+${name}\\s*=\\s*(-?[0-9.]+)`, 'm').exec(source)
    return found === null ? undefined : Number(found[1])
}

/** The script with a top-level `local <name> = <number>` set to `value`. */
export function setLocalNumber(source: string, name: string, value: number): string {
    return source.replace(new RegExp(`^(local\\s+${name}\\s*=\\s*)(-?[0-9.]+)`, 'm'), `$1${String(value)}`)
}
