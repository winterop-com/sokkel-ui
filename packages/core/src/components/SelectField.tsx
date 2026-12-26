'use client'

import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { Field, type FieldWords, type IssuePlacement, type RequiredMark } from './Field'
import { describedBy, shutBy } from './Field.shared'
import { type Issue } from './IssueMark'
import { worst } from './IssueMark.shared'
import { ThemeSwatch } from './theme-swatch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'

/** One option in a select field. */
export interface SelectFieldOption {
    value: string
    label: string
    /**
     * The part before the label, such as a status dot or the icon of a kind. It shows in the list, and
     * in the select when the option is selected.
     */
    icon?: ReactNode
    /**
     * The theme whose sample is before the option in place of an icon, with the look that it has in
     * the theme picker. If some options have a sample, an option without one has an empty dashed box,
     * so that the labels align.
     */
    swatch?: string
    /**
     * A muted fact about the option in the list, such as the value that it would inherit or what a
     * role can do. It is at the end of the row, or under the label with `detailPlacement="below"`. The
     * select shows it only with `chosenDetail`.
     */
    detail?: ReactNode
    /** The option shows in the list, but the user cannot select it. */
    disabled?: boolean
}

export interface SelectFieldProps {
    id: string
    label: string
    /** A short note beside the label: a unit, a format or a default. */
    hint?: string
    /** The hint is the name of a key, so it shows in the code face. */
    keyHint?: boolean
    /** A sentence between the label and the select that explains the question. */
    description?: string
    /** A sentence under the select. */
    help?: string
    required?: boolean
    /** How `required` is marked: a star in the label, or the word after it. */
    requiredMark?: RequiredMark
    /** The value that applies when nothing is selected, under the select: "Default is api". */
    fallback?: string
    /** Why the value is refused, as one critical issue. */
    error?: string | null
    issues?: readonly Issue[]
    /**
     * Where the issues show. `mark` puts them behind the issue mark at the select's end. `below` puts
     * them as lines under the select in their ink, for a short form where the reason is the only thing
     * to read.
     */
    issuePlacement?: IssuePlacement
    issueOpen?: boolean
    onIssueOpenChange?: (open: boolean) => void
    options: readonly SelectFieldOption[]
    /** The value of the selected option. An empty string, or a value that no option has, selects none. */
    value?: string
    defaultValue?: string
    /** The text while nothing is selected. */
    placeholder?: string
    /** Shows the labels of the options in the code face, for keys and names. */
    mono?: boolean
    /** The place of each option's `detail` in the list: at the end of the row, or on a second line under its label. */
    detailPlacement?: 'end' | 'below'
    /** The select shows the `detail` of the selected option after its label, muted and on the same line. */
    chosenDetail?: boolean
    autoFocus?: boolean
    readOnly?: boolean
    /**
     * Why the user cannot change the value now. With a reason, the field is disabled and shows the
     * reason on hover, on focus and on a tap. The reason is also its description, as for a disabled
     * button.
     */
    reason?: ReactNode
    disabled?: boolean
    onValueChange?: (value: string) => void
    /** Classes for the field, such as its span in a grid. */
    className?: string
    words?: Partial<FieldWords>
}

/**
 * A choice from a list, with a label. It is a `Field` with the library's select inside, and has the
 * layout of `TextField` and `NumberField`. The label names the select, and the help line describes it.
 * An issue marks the select as invalid and gives its edge a color. `placeholder` shows while nothing
 * is selected. `readOnly` shows the value, and the list does not open.
 *
 * The `icon` of an option, or the `swatch` of a theme, is before its label, with a space of 8. It
 * shows in the list, and in the select when the option is selected. The `detail` of an option is a
 * muted fact at the end of its row in the list. With `detailPlacement="below"`, it is on a second line
 * under the label. `chosenDetail` also shows the detail of the selected option in the select, after
 * its label.
 */
export function SelectField({
    id,
    label,
    hint,
    keyHint,
    description,
    help,
    required,
    requiredMark,
    fallback,
    error,
    issues = [],
    issuePlacement,
    issueOpen,
    onIssueOpenChange,
    options,
    value,
    defaultValue,
    placeholder,
    mono = false,
    detailPlacement = 'end',
    chosenDetail = false,
    autoFocus,
    readOnly,
    reason,
    disabled,
    onValueChange,
    className,
    words,
}: SelectFieldProps) {
    const all: Issue[] = [...(error === undefined || error === null ? [] : [{ tone: 'critical' as const, text: error }]), ...issues]
    const invalid = worst(all) === 'critical' || undefined
    const known = (given: string | undefined) =>
        given === undefined ? undefined : options.some((option) => option.value === given) ? given : null
    const swatches = options.some((option) => option.swatch !== undefined)
    // An option's lead: its theme's swatch where the options have them, else its icon.
    const leadOf = (option: SelectFieldOption) => (swatches ? <ThemeSwatch theme={option.swatch ?? null} /> : option.icon)
    // With leads or a chosen detail, the select draws the chosen option's lead and detail with its label; without, its label alone.
    const drawn = chosenDetail || swatches || options.some((option) => option.icon !== undefined)
    const shown = (chosen: string | null) => {
        const option = options.find((one) => one.value === chosen)
        return option === undefined ? (
            placeholder
        ) : (
            <OptionRow lead={leadOf(option)} swatch={swatches} label={option.label} detail={chosenDetail ? option.detail : undefined} />
        )
    }
    return (
        <Field
            id={id}
            label={label}
            hint={hint}
            keyHint={keyHint}
            description={description}
            help={help}
            fallback={fallback}
            required={required}
            requiredMark={requiredMark}
            issues={all}
            issuePlacement={issuePlacement}
            issueOpen={issueOpen}
            onIssueOpenChange={onIssueOpenChange}
            reason={reason}
            className={className}
            words={words}
        >
            <Select
                items={options}
                value={known(value)}
                defaultValue={known(defaultValue)}
                onValueChange={(next) => onValueChange?.(next ?? '')}
                readOnly={readOnly}
                disabled={disabled === true || shutBy(reason)}
                required={required}
            >
                <SelectTrigger
                    id={id}
                    autoFocus={autoFocus}
                    aria-invalid={invalid}
                    aria-required={required === true || undefined}
                    aria-describedby={describedBy(id, {
                        help,
                        description,
                        fallback,
                        reason,
                        issuesBelow: issuePlacement === 'below' && all.length > 0,
                    })}
                    className={cn('w-full', mono && 'font-mono')}
                >
                    {drawn ? <SelectValue placeholder={placeholder}>{shown}</SelectValue> : <SelectValue placeholder={placeholder} />}
                </SelectTrigger>
                <SelectContent>
                    {options.map((option) => (
                        <SelectItem
                            key={option.value}
                            value={option.value}
                            disabled={option.disabled}
                            detail={option.detail}
                            detailPlacement={detailPlacement}
                            className={cn(mono && 'font-mono')}
                        >
                            {!swatches && option.icon === undefined ? (
                                option.label
                            ) : (
                                <OptionRow lead={leadOf(option)} swatch={swatches} label={option.label} />
                            )}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </Field>
    )
}

/**
 * An option's lead before its label, and its detail after it in the select: an icon sized and toned
 * as the rest of the field's, or a theme's swatch as it is drawn.
 */
function OptionRow({ lead, swatch, label, detail }: { lead: ReactNode; swatch: boolean; label: string; detail?: ReactNode }) {
    return (
        <>
            {lead !== undefined &&
                (swatch ? (
                    lead
                ) : (
                    <span aria-hidden className="flex shrink-0 items-center text-muted-foreground [&_svg]:size-4">
                        {lead}
                    </span>
                ))}
            <span className="min-w-0 truncate">{label}</span>
            {detail !== undefined && <span className="min-w-0 shrink-[2] truncate text-xs text-muted-foreground">{detail}</span>}
        </>
    )
}
