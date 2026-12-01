import { AttachmentList } from '@winterop-com/sokkel-ui/AttachmentList'
import { DialogShell } from '@winterop-com/sokkel-ui/DialogShell'
import { Dot } from '@winterop-com/sokkel-ui/Dot'
import { FilePreview } from '@winterop-com/sokkel-ui/FilePreview'
import { FileTypeIcon } from '@winterop-com/sokkel-ui/FileList'
import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import { ImageLightbox } from '@winterop-com/sokkel-ui/ImageLightbox'
import { Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { Letter as LetterPart } from '@winterop-com/sokkel-ui/Letter'
import { Markdown } from '@winterop-com/sokkel-ui/Markdown'
import { PaneHeader } from '@winterop-com/sokkel-ui/PaneHeader'
import { StarButton } from '@winterop-com/sokkel-ui/StarButton'
import { useSplitPane } from '@winterop-com/sokkel-ui/SplitPane'
import { Badge } from '@winterop-com/sokkel-ui/primitives/badge'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { toast } from '@winterop-com/sokkel-ui/primitives/toast'
import { Archive, ArchiveRestore, ArrowLeft, Download, Forward, Inbox, MailOpen, Reply, ReplyAll, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { destroy, move, setStarred, setUnread } from '../actions'
import { composeFrom } from '../compose'
import { detailOf, labelOf, ME, nameOf, snoozed, type Letter, type MailFile, type Thread } from '../data'
import { openFile, saveFile } from '../files'
import { aheadTime, counted, letterTime } from '../format'
import { LabelMenu, SnoozeMenu } from '../parts/menus'
import { pictureOf } from '../pictures'

/**
 * The files of a letter: its pictures, each opening full screen among the others, then the rest,
 * with a look inside those that can be read. A file opens whole in a dialog when it can be read,
 * and in a new tab when it cannot; each saves to disk.
 */
function Files({ files }: { files: readonly MailFile[] }) {
    const [shown, setShown] = useState<MailFile | null>(null)
    const images = files.filter((file) => file.kind === 'image' && pictureOf(file) !== undefined)
    const others = files.filter((file) => !images.includes(file))
    const gallery = images.map((file) => ({
        src: pictureOf(file) ?? '',
        alt: file.name,
    }))
    const readable = others.filter((file) => file.text !== undefined)
    return (
        <>
            {images.length > 0 && (
                <Row gap="sm" wrap>
                    {images.map((file, index) => (
                        <ImageLightbox
                            key={file.id}
                            src={gallery[index].src}
                            alt={file.name}
                            images={gallery}
                            index={index}
                            className="w-40"
                        />
                    ))}
                </Row>
            )}
            {others.length > 0 && (
                <AttachmentList
                    files={others.map((file) => ({
                        id: file.id,
                        name: file.name,
                        detail: detailOf(file),
                        icon: <FileTypeIcon kind={file.kind} />,
                    }))}
                    onOpen={(id) => {
                        const file = others.find((one) => one.id === id)
                        if (file === undefined) return
                        if (file.text !== undefined) setShown(file)
                        else if (!openFile(file)) toast.add({ title: `${file.name} was kept without its contents` })
                    }}
                    onDownload={(id) => {
                        const file = others.find((one) => one.id === id)
                        if (file !== undefined && !saveFile(file)) toast.add({ title: `${file.name} was kept without its contents` })
                    }}
                />
            )}
            {readable.map((file) => (
                <FilePreview key={file.id} name={file.name} kind={file.kind} text={file.text} maxRows={6} />
            ))}
            <DialogShell
                open={shown !== null}
                onOpenChange={(open) => {
                    if (!open) setShown(null)
                }}
                width="xl"
                title={shown?.name ?? ''}
                actions={
                    shown !== null && (
                        <Button variant="ghost" onClick={() => saveFile(shown)}>
                            <Download aria-hidden />
                            Download
                        </Button>
                    )
                }
                words={{ cancel: 'Close' }}
            >
                {shown !== null && <FilePreview name={shown.name} kind={shown.kind} text={shown.text} />}
            </DialogShell>
        </>
    )
}

function LetterView({
    letter,
    open,
    last,
    now,
    onToggle,
    thread,
}: {
    letter: Letter
    open: boolean
    last: boolean
    now: number
    onToggle: () => void
    thread: Thread
}) {
    const names = [...letter.to, ...letter.cc].map((address) => (address === ME ? 'me' : nameOf(address)))
    return (
        <LetterPart
            from={{
                name: letter.from === ME ? 'Ada (me)' : nameOf(letter.from),
                address: letter.from,
            }}
            to={names}
            time={letterTime(letter.at, now)}
            attached={letter.files.length > 0}
            snippet={letter.body.replace(/\s+/g, ' ')}
            open={open}
            onOpenChange={onToggle}
            foldable={!last}
        >
            <Markdown content={letter.body} />
            {letter.files.length > 0 && <Files files={letter.files} />}
            {last && (
                <Row wrap>
                    <Button variant="outline" size="sm" onClick={() => composeFrom(thread, 'reply')}>
                        <Reply aria-hidden />
                        Reply
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => composeFrom(thread, 'all')}>
                        <ReplyAll aria-hidden />
                        Reply all
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => composeFrom(thread, 'forward')}>
                        <Forward aria-hidden />
                        Forward
                    </Button>
                </Row>
            )}
        </LetterPart>
    )
}

/** An open conversation: its tools, its subject and labels, and its letters, the read ones folded. */
export function Reading({
    thread,
    all,
    now,
    onBack,
    onGone,
}: {
    thread: Thread
    all: readonly Thread[]
    now: number
    onBack: () => void
    /** Called once the conversation leaves the list it was opened from. */
    onGone: () => void
}) {
    const alone = useSplitPane()?.alone === 'second'
    const latest = thread.letters[thread.letters.length - 1]
    // The letters the reader has not read, and the latest, start open; the rest are folded.
    const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set([latest.id]))
    const ids = [thread.id]
    const trashed = thread.box === 'trash'
    const sleeping = snoozed(thread, now)
    return (
        <Stack gap="none" className="h-full min-h-0">
            <PaneHeader
                start={
                    <>
                        {alone && (
                            <Button variant="ghost" size="sm" onClick={onBack}>
                                <ArrowLeft aria-hidden />
                                Back
                            </Button>
                        )}
                        {thread.box === 'inbox' ? (
                            <IconButton
                                label="Archive"
                                shortcut="E"
                                onClick={() => {
                                    move(all, ids, 'archive')
                                    onGone()
                                }}
                            >
                                <Archive aria-hidden />
                            </IconButton>
                        ) : (
                            <IconButton
                                label="Move to the inbox"
                                onClick={() => {
                                    move(all, ids, 'inbox')
                                    onGone()
                                }}
                            >
                                {trashed ? <ArchiveRestore aria-hidden /> : <Inbox aria-hidden />}
                            </IconButton>
                        )}
                        <IconButton
                            label={trashed ? 'Delete forever' : 'Delete'}
                            shortcut="#"
                            destructive
                            onClick={() => {
                                if (trashed) destroy(ids)
                                else move(all, ids, 'trash')
                                onGone()
                            }}
                        >
                            <Trash2 aria-hidden />
                        </IconButton>
                        <IconButton
                            label="Mark as unread"
                            shortcut="Shift U"
                            onClick={() => {
                                setUnread(ids, true)
                                onBack()
                            }}
                        >
                            <MailOpen aria-hidden />
                        </IconButton>
                        <SnoozeMenu ids={ids} sleeping={sleeping} onDone={onGone} />
                        <LabelMenu all={all} ids={ids} />
                    </>
                }
                actions={
                    <>
                        <IconButton label="Reply" shortcut="R" onClick={() => composeFrom(thread, 'reply')}>
                            <Reply aria-hidden />
                        </IconButton>
                        <IconButton label="Reply all" shortcut="A" onClick={() => composeFrom(thread, 'all')}>
                            <ReplyAll aria-hidden />
                        </IconButton>
                        <IconButton label="Forward" shortcut="F" onClick={() => composeFrom(thread, 'forward')}>
                            <Forward aria-hidden />
                        </IconButton>
                    </>
                }
            />
            <div className="min-h-0 flex-1 overflow-y-auto">
                <PaneHeader
                    as="h1"
                    size="lg"
                    title={thread.subject}
                    actions={
                        <StarButton
                            starred={thread.starred}
                            onStarredChange={(starred) => setStarred(ids, starred)}
                            shortcut="S"
                            words={{ star: 'Star', unstar: 'Remove the star' }}
                        />
                    }
                >
                    <Row gap="xs" wrap>
                        {thread.labels.map((id) => {
                            const label = labelOf(id)
                            return label === undefined ? null : (
                                <Badge key={id} variant="outline">
                                    <Dot color={label.color} size="sm" />
                                    {label.label}
                                </Badge>
                            )
                        })}
                        <Badge variant="outline">{counted(thread.letters.length, 'letter')}</Badge>
                        {sleeping && thread.snoozedUntil !== undefined && (
                            <Badge variant="outline">Snoozed until {aheadTime(thread.snoozedUntil, now)}</Badge>
                        )}
                        {thread.replyDue !== undefined && <Badge variant="outline">{nameOf(thread.replyDue.from)} is writing back</Badge>}
                    </Row>
                </PaneHeader>
                {thread.letters.map((letter, index) => {
                    const last = index === thread.letters.length - 1
                    return (
                        <LetterView
                            key={letter.id}
                            letter={letter}
                            thread={thread}
                            now={now}
                            open={last || open.has(letter.id)}
                            last={last}
                            onToggle={() =>
                                setOpen((current) => {
                                    const next = new Set(current)
                                    if (next.has(letter.id)) next.delete(letter.id)
                                    else next.add(letter.id)
                                    return next
                                })
                            }
                        />
                    )
                })}
            </div>
        </Stack>
    )
}
