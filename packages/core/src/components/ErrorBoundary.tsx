'use client'

import { Component, type ErrorInfo, type ReactNode } from 'react'

import { PageState, type PageStateHeadingLevel } from './PageState'
import { LocaleContext, type LocaleState } from '../lib/words'
import { ERROR_BOUNDARY_PART, ERROR_BOUNDARY_WORDS } from './ErrorBoundary.shared'

export { ERROR_BOUNDARY_PART, ERROR_BOUNDARY_WORDS } from './ErrorBoundary.shared'

/** The words of a caught failure. */
export interface ErrorBoundaryWords {
    /** The heading over the failure. */
    heading: string
    /** The button that draws the content again. */
    retry: string
}

export interface ErrorBoundaryProps {
    children: ReactNode
    /** When this value changes, the boundary clears a caught failure and draws the content again. An example is the shown route. */
    resetKey?: unknown
    /** Called for each caught failure, with the place in the tree that threw it, for an app's own error reports. */
    onError?: (error: Error, info: ErrorInfo) => void
    /** The element of the failure's heading. The default is `h1`, for a failure that replaces the page, as in `Shell`. */
    headingLevel?: PageStateHeadingLevel
    /** Draws the failure with a page's own padding, as `Page` does, for a boundary around a full page. */
    inset?: boolean
    words?: Partial<ErrorBoundaryWords>
}

interface ErrorBoundaryState {
    error: Error | null
    resetKey: unknown
}

/**
 * Catches a failure that its content throws when it draws, such as an address that it cannot read
 * or a value of the wrong shape. A failed page (`PageState`) replaces the content, with the
 * failure's message and Try again, and the rest of the app stays. The failure clears when
 * `resetKey` changes and when the address changes, by the browser's back button, a link or a hash
 * route. Thus a person can recover if they leave the page. `Shell` has one around its page.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    static contextType = LocaleContext

    state: ErrorBoundaryState = { error: null, resetKey: this.props.resetKey }

    static getDerivedStateFromError(thrown: unknown): Partial<ErrorBoundaryState> {
        return { error: thrown instanceof Error ? thrown : new Error(String(thrown)) }
    }

    static getDerivedStateFromProps(props: ErrorBoundaryProps, state: ErrorBoundaryState): Partial<ErrorBoundaryState> | null {
        if (Object.is(props.resetKey, state.resetKey)) return null
        return { error: null, resetKey: props.resetKey }
    }

    componentDidCatch(error: Error, info: ErrorInfo): void {
        this.props.onError?.(error, info)
    }

    componentDidMount(): void {
        window.addEventListener('popstate', this.reset)
        window.addEventListener('hashchange', this.reset)
    }

    componentWillUnmount(): void {
        window.removeEventListener('popstate', this.reset)
        window.removeEventListener('hashchange', this.reset)
    }

    reset = (): void => {
        if (this.state.error !== null) this.setState({ error: null })
    }

    render(): ReactNode {
        const { error } = this.state
        if (error === null) return this.props.children
        const own = (this.context as LocaleState | null)?.words(ERROR_BOUNDARY_PART) ?? ERROR_BOUNDARY_WORDS
        const words = { ...own, ...this.props.words }
        const failure = (
            <PageState
                loading={false}
                error={error.message === '' ? error.name : error.message}
                onRetry={this.reset}
                headingLevel={this.props.headingLevel ?? 'h1'}
                words={{ refused: words.heading, retry: words.retry }}
            >
                {null}
            </PageState>
        )
        if (this.props.inset !== true) return failure
        return <div className="flex flex-col px-(--density-page-inset) pt-(--density-page-top) pb-10">{failure}</div>
    }
}
