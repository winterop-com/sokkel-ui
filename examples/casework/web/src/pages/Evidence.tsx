import { Callout } from '@winterop-com/sokkel-ui/Callout'
import { CheckboxField } from '@winterop-com/sokkel-ui/CheckboxField'
import { ChipBar } from '@winterop-com/sokkel-ui/ChipBar'
import { CopyButton } from '@winterop-com/sokkel-ui/CopyButton'
import { DataTable, type DataColumn } from '@winterop-com/sokkel-ui/DataTable'
import { DescriptionList } from '@winterop-com/sokkel-ui/DescriptionList'
import { FileList, formatSize, sortFiles, type FileEntry, type FileMark, type FileSort } from '@winterop-com/sokkel-ui/FileList'
import { FilePreview } from '@winterop-com/sokkel-ui/FilePreview'
import { ImageAnnotations } from '@winterop-com/sokkel-ui/ImageAnnotations'
import { ImageLightbox } from '@winterop-com/sokkel-ui/ImageLightbox'
import { InlineEdit } from '@winterop-com/sokkel-ui/InlineEdit'
import { Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { PanelSection, SidePanel } from '@winterop-com/sokkel-ui/SidePanel'
import { TagChips } from '@winterop-com/sokkel-ui/TagChips'
import { download } from '@winterop-com/sokkel-ui/lib/download'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { CheckCheck, Download, FilePlus, FileSearch, Scale, ScanSearch, ShieldCheck, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'

import { captures, findings, newId } from '../data'
import type { CaseView } from '../desk'
import { formatWhen } from '../format'
import { picture, pictureSrc } from '../imagery'
import { SOURCE_KINDS, SOURCE_WORDS, type CaptureRow, type SourceKind } from '../model'
import { AddFilesDialog, NewFindingDialog } from '../parts/dialogs'
import { sha256 } from '../sim'

/** The address a capture's picture is drawn from, when it has one. */
export function pictureOf(capture: CaptureRow): string | undefined {
    if (capture.picture === undefined) return undefined
    return 'src' in capture.picture ? capture.picture.src : pictureSrc(capture.picture.scene, capture.picture.seed)
}

/** The content a capture's hash was taken of, when the log keeps it whole. */
function contentOf(capture: CaptureRow): string | undefined {
    if (capture.picture !== undefined)
        return 'scene' in capture.picture ? picture(capture.picture.scene, capture.picture.seed).svg : undefined
    return capture.text
}

/** Where a capture came from, in words. */
export function sourceWords(capture: CaptureRow): string {
    return capture.kind === 'file' ? 'Added by hand' : SOURCE_WORDS[capture.kind]
}

type Filter = 'all' | 'new' | SourceKind | 'file'

/** A capture as a row of the log, with where it came from for the source column. */
interface CaptureEntry extends FileEntry {
    source: string
}

const CAPTURE_COLUMNS: DataColumn<CaptureEntry>[] = [
    {
        id: 'source',
        header: 'Source',
        width: '8rem',
        stack: 'secondary',
        sortValue: (entry) => entry.source,
        cell: (entry) => <span className="text-muted-foreground">{entry.source}</span>,
    },
]

const NOT_REVIEWED: FileMark = { label: 'Not reviewed' }
const CITED: FileMark = { label: 'Cited in a finding', tone: 'muted', icon: Scale }

/** The case's evidence log: every capture with its source, time and size, newest first; a row opens it beside the list. */
export function Evidence({ view, selected }: { view: CaseView; selected: string | undefined }) {
    const [filter, setFilter] = useState<Filter>('all')
    const [sort, setSort] = useState<FileSort>({ key: 'modified', direction: 'desc' })
    const [chosen, setChosen] = useState<string[]>([])
    const [adding, setAdding] = useState(false)
    const caseId = view.row.id
    const unreviewed = view.captures.filter((capture) => !capture.reviewed)
    const shown = view.captures.filter((capture) =>
        filter === 'all' ? true : filter === 'new' ? !capture.reviewed : capture.kind === filter,
    )
    const cited = new Set(view.findings.flatMap((finding) => finding.evidence))
    const entries: CaptureEntry[] = sortFiles(
        shown.map((capture) => {
            const marks = [...(capture.reviewed ? [] : [NOT_REVIEWED]), ...(cited.has(capture.id) ? [CITED] : [])]
            return {
                id: capture.id,
                name: capture.name,
                kind: capture.file,
                size: capture.size,
                modified: formatWhen(capture.at),
                modifiedAt: new Date(capture.at).toISOString(),
                owner: capture.by,
                source: sourceWords(capture),
                ...(marks.length === 0 ? {} : { marks }),
                ...(capture.picture === undefined ? {} : { thumbnail: pictureOf(capture) }),
            }
        }),
        sort,
        CAPTURE_COLUMNS,
    )
    const kinds = [...SOURCE_KINDS, 'file' as const].filter((kind) => view.captures.some((capture) => capture.kind === kind))
    const picked = chosen.filter((id) => shown.some((capture) => capture.id === id))
    return (
        <>
            <PageHeader
                title="Evidence"
                count={view.captures.length}
                description="Every capture the collectors and the analysts brought in, with its source, its time and its SHA-256. A dot marks one not reviewed yet, the scales one a finding cites."
                actions={
                    <>
                        {picked.length > 0 && (
                            <Button
                                variant="outline"
                                onClick={() => {
                                    void Promise.all(picked.map((id) => captures.update(id, { reviewed: true })))
                                    setChosen([])
                                }}
                            >
                                <CheckCheck />
                                Mark reviewed
                            </Button>
                        )}
                        <Button onClick={() => setAdding(true)}>
                            <FilePlus />
                            Add files
                        </Button>
                    </>
                }
            />
            <Stack gap="md">
                <ChipBar<Filter>
                    label="Show"
                    value={filter}
                    onValueChange={setFilter}
                    chips={[
                        { value: 'all', label: `All ${String(view.captures.length)}` },
                        { value: 'new', label: `Not reviewed ${String(unreviewed.length)}` },
                        ...kinds.map((kind) => ({
                            value: kind,
                            label: kind === 'file' ? 'Added by hand' : SOURCE_WORDS[kind],
                        })),
                    ]}
                />
                <FileList
                    entries={entries}
                    sort={sort}
                    onSortChange={setSort}
                    selected={picked}
                    onSelectedChange={setChosen}
                    active={selected}
                    onOpen={(entry) => navigate(`/cases/${caseId}/evidence/${entry.id}`)}
                    columns={CAPTURE_COLUMNS}
                    empty="No capture here yet. The collectors bring new ones in as they run."
                    words={{ owner: 'Collected by', modified: 'Captured' }}
                />
            </Stack>
            <AddFilesDialog key={String(adding)} open={adding} onOpenChange={setAdding} caseId={caseId} />
        </>
    )
}

interface MarkRow {
    id: string
    index: number
    label: string
    confidence: number | undefined
}

/** A capture beside the log: what it holds, where and when it came from, its hash checked again, and the findings that cite it. */
export function CapturePanel({ view, id }: { view: CaseView; id: string }) {
    const capture = view.captures.find((one) => one.id === id)
    const [checked, setChecked] = useState<{ id: string; matches: boolean } | null>(null)
    const [activeMark, setActiveMark] = useState<string | undefined>(undefined)
    const [naming, setNaming] = useState<string | undefined>(undefined)
    const [stating, setStating] = useState(false)
    if (capture === undefined)
        return (
            <SidePanel
                tabs={[
                    {
                        id: 'capture',
                        label: 'Capture',
                        content: <PanelSection title="Not found">This capture has left the log.</PanelSection>,
                    },
                ]}
            />
        )
    const src = pictureOf(capture)
    const marks = capture.marks ?? []
    const source = view.sources.find((one) => one.id === capture.source)
    const content = contentOf(capture)
    const named = capture.entities.flatMap((entityId) => {
        const entity = view.entityById.get(entityId)
        return entity === undefined ? [] : [entity]
    })
    const verify = () => {
        if (content === undefined) return
        setChecked({ id: capture.id, matches: sha256(content) === capture.hash })
    }
    const result = checked?.id === capture.id ? checked : null
    const preview =
        src !== undefined ? (
            <ImageLightbox src={src} alt={capture.name} boxes={marks} numbered className="w-full" />
        ) : (
            <FilePreview
                name={capture.name}
                kind={capture.file}
                {...(capture.text === undefined ? {} : { text: capture.text })}
                {...(capture.language === undefined ? {} : { language: capture.language })}
            />
        )
    const details = (
        <>
            <PanelSection
                title="Capture"
                actions={
                    content !== undefined && (
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                                download(
                                    capture.name,
                                    content,
                                    capture.file === 'image'
                                        ? 'image/svg+xml'
                                        : capture.file === 'json'
                                          ? 'application/json'
                                          : 'text/plain;charset=utf-8',
                                )
                            }
                        >
                            <Download />
                            Download
                        </Button>
                    )
                }
            >
                {preview}
            </PanelSection>
            <PanelSection title="Record">
                <Stack gap="md">
                    <DescriptionList
                        size="sm"
                        items={[
                            { term: 'Name', value: capture.name, code: true },
                            {
                                term: 'Source',
                                value: source === undefined ? sourceWords(capture) : `${source.name} (${sourceWords(capture)})`,
                            },
                            { term: 'Captured', value: formatWhen(capture.at), numeric: true },
                            { term: 'Collected by', value: capture.by },
                            { term: 'Size', value: formatSize(capture.size), numeric: true },
                            {
                                term: 'SHA-256',
                                wide: true,
                                code: true,
                                value: (
                                    <Row gap="xs" align="start">
                                        <span className="min-w-0 break-all">{capture.hash}</span>
                                        <CopyButton value={capture.hash} size="xs" />
                                    </Row>
                                ),
                            },
                        ]}
                    />
                    {result !== null && (
                        <Callout tone={result.matches ? 'good' : 'critical'}>
                            {result.matches
                                ? 'The content hashes to the same SHA-256: it has not changed since it was captured.'
                                : 'The content no longer hashes to the SHA-256 it was captured with.'}
                        </Callout>
                    )}
                    <Row gap="sm" wrap>
                        {content !== undefined && (
                            <Button size="sm" variant="outline" onClick={verify}>
                                <ShieldCheck />
                                Check the hash
                            </Button>
                        )}
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void captures.update(capture.id, { reviewed: !capture.reviewed })}
                        >
                            <CheckCheck />
                            {capture.reviewed ? 'Mark not reviewed' : 'Mark reviewed'}
                        </Button>
                    </Row>
                </Stack>
            </PanelSection>
            <PanelSection title="About">
                {named.length > 0 ? (
                    <TagChips
                        tags={named.map((entity) => entity.name)}
                        variant="outline"
                        onSelect={(_, index) => navigate(`/cases/${capture.case}/entities/${named[index]?.id ?? ''}`)}
                    />
                ) : (
                    <span className="text-muted-foreground">It names no entity of the case.</span>
                )}
            </PanelSection>
            <PanelSection
                title="Cited in"
                actions={
                    <Button size="sm" variant="ghost" onClick={() => setStating(true)}>
                        <Scale />
                        New finding
                    </Button>
                }
            >
                {view.findings.length === 0 ? (
                    <span className="text-muted-foreground">The case has no finding yet.</span>
                ) : (
                    <Stack gap="sm">
                        {view.findings.map((finding) => (
                            <CheckboxField
                                key={finding.id}
                                label={finding.statement}
                                checked={finding.evidence.includes(capture.id)}
                                onCheckedChange={(cite) =>
                                    void findings.update(finding.id, (row) => ({
                                        evidence: cite ? [...row.evidence, capture.id] : row.evidence.filter((one) => one !== capture.id),
                                    }))
                                }
                            />
                        ))}
                    </Stack>
                )}
            </PanelSection>
        </>
    )
    const markRows: MarkRow[] = marks.map((mark, index) => ({
        id: mark.id,
        index: index + 1,
        label: mark.label ?? '',
        confidence: mark.confidence,
    }))
    const markColumns: DataColumn<MarkRow>[] = [
        { id: 'number', header: 'Number', width: '3rem', cell: (row) => row.index, stack: 'lead' },
        {
            id: 'label',
            header: 'Label',
            width: 'minmax(8rem,1fr)',
            stackTitle: 'free',
            cell: (row) => (
                <InlineEdit
                    key={row.id === naming ? `${row.id}-naming` : row.id}
                    label={`Label of mark ${String(row.index)}`}
                    value={row.label}
                    placeholder="Name it"
                    defaultEditing={row.id === naming}
                    onSave={(label) =>
                        captures
                            .update(capture.id, (current) => ({
                                marks: (current.marks ?? []).map((mark) => (mark.id === row.id ? { ...mark, label: label.trim() } : mark)),
                            }))
                            .then(() => undefined)
                    }
                />
            ),
        },
        {
            id: 'confidence',
            header: 'Finder',
            width: '4.5rem',
            align: 'end',
            stack: 'secondary',
            cell: (row) => (row.confidence === undefined ? 'By hand' : `${String(Math.round(row.confidence * 100))}%`),
        },
    ]
    const marksTab =
        src === undefined
            ? []
            : [
                  {
                      id: 'marks',
                      label: `Marks ${String(marks.length)}`,
                      icon: ScanSearch,
                      content: (
                          <PanelSection title="What the picture shows">
                              <Stack gap="md">
                                  <ImageAnnotations
                                      src={src}
                                      alt={capture.name}
                                      boxes={marks}
                                      numbered
                                      active={activeMark}
                                      onActiveChange={setActiveMark}
                                      onDraw={(rect) => {
                                          const id = newId('mark')
                                          void captures.update(capture.id, (current) => ({
                                              marks: [...(current.marks ?? []), { id, ...rect }],
                                          }))
                                          setActiveMark(id)
                                          setNaming(id)
                                      }}
                                  />
                                  <DataTable
                                      rowHeight="auto"
                                      variant="list"
                                      framed={false}
                                      minWidth="auto"
                                      columns={markColumns}
                                      rows={markRows}
                                      rowKey={(row) => row.id}
                                      opened={(row) => row.id === activeMark}
                                      onOpen={(row) => setActiveMark(row.id)}
                                      rowActions={(row) => [
                                          {
                                              id: 'remove',
                                              label: 'Remove the mark',
                                              icon: <Trash2 />,
                                              destructive: true,
                                              onSelect: () =>
                                                  void captures.update(capture.id, (current) => ({
                                                      marks: (current.marks ?? []).filter((mark) => mark.id !== row.id),
                                                  })),
                                          },
                                      ]}
                                      empty="No mark on the picture. Drag on it to draw one."
                                  />
                              </Stack>
                          </PanelSection>
                      ),
                  },
              ]
    return (
        <>
            <SidePanel defaultSize={440} tabs={[{ id: 'capture', label: 'Capture', icon: FileSearch, content: details }, ...marksTab]} />
            <NewFindingDialog
                key={`${capture.id}-${String(stating)}`}
                open={stating}
                onOpenChange={setStating}
                caseId={capture.case}
                evidence={[capture.id]}
            />
        </>
    )
}
