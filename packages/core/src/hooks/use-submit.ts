'use client'

import { useEffect, useRef, useState } from 'react'

import type { ServerIssue } from '../components/schema/SchemaForm'

export interface SubmitOptions {
    /**
     * Returns whether the form can be sent, and shows what stops it, as `submit` of `useSchemaForm` does.
     * If it returns false, the press sends nothing.
     */
    check?: () => boolean
    /**
     * Whether the send must wait, such as for files in upload or for the schema checker to load. A press
     * during that time is held, and the form is sent when the value is false. The hook reads a function at
     * each press and render, for a form made after the submit, as `() => form.checking`.
     */
    waiting?: boolean | (() => boolean)
    /** Sends the form. It returns the issues from the server, at their fields, or nothing. */
    send: () => Promise<readonly ServerIssue[] | void>
}

/** The state of a submit. */
export interface Submit {
    /** Requests the send: it waits if necessary, checks, and then sends. Only one send runs at a time. */
    submit: () => void
    /** Whether a press waits for something to complete. */
    held: boolean
    /** Whether the send is in progress. */
    sending: boolean
    /** Whether the submit is held or in progress. The button then shows a spinner and accepts no second press. */
    busy: boolean
    /** The issues from the server on the last send. Pass them to `useSchemaForm` as `issues`. */
    issues: readonly ServerIssue[]
    /** Why the last send failed completely, such as a network error. It is empty after a send that reaches the server. */
    error: unknown
    /** Whether the server accepted the last send. */
    done: boolean
}

const NONE: readonly ServerIssue[] = []

/**
 * The submit of a form, from the press to the response of the server. `waiting` holds it until uploads and
 * checks are complete. `check` then shows what stops the form, and can refuse the press. The hook ignores
 * a second press while the first is held or in progress. The issues from the server come back as `issues`,
 * at their fields.
 */
export function useSubmit({ check, waiting = false, send }: SubmitOptions): Submit {
    const [held, setHeld] = useState(false)
    const [sending, setSending] = useState(false)
    const [issues, setIssues] = useState<readonly ServerIssue[]>(NONE)
    const [error, setError] = useState<unknown>(undefined)
    const [done, setDone] = useState(false)
    const inFlight = useRef(false)
    const latest = useRef({ check, send, waiting })
    latest.current = { check, send, waiting }

    const go = () => {
        if (inFlight.current) return
        const { check: allowed, send: post, waiting: wait } = latest.current
        // Held first: what is waited for may be the check itself, and the check runs once it is done.
        if (typeof wait === 'function' ? wait() : wait) {
            setHeld(true)
            return
        }
        if (allowed !== undefined && !allowed()) {
            setHeld(false)
            return
        }
        inFlight.current = true
        setHeld(false)
        setSending(true)
        setError(undefined)
        // A sender that throws before it answers fails the send as one that rejects does.
        new Promise<readonly ServerIssue[] | void>((answer) => answer(post()))
            .then(
                (refused) => {
                    const said = refused ?? NONE
                    setIssues(said)
                    setDone(said.length === 0)
                },
                (failure: unknown) => {
                    setError(failure)
                    setDone(false)
                },
            )
            .finally(() => {
                inFlight.current = false
                setSending(false)
            })
    }

    // A held press goes as soon as nothing is waited for.
    useEffect(() => {
        if (held && !(typeof waiting === 'function' ? waiting() : waiting)) go()
    })

    return { submit: go, held, sending, busy: held || sending, issues, error, done }
}
