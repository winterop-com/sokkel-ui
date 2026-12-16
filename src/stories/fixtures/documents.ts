/**
 * A one-page PDF for the stories' document files: a run report written as PDF text, handed out as a
 * blob URL made in the page, so a PDF file has a preview with nothing fetched. The same on every
 * render.
 */
const RUN_REPORT_BASE64 =
    'JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5' +
    'cGUgL1BhZ2VzIC9LaWRzIFszIDAgUl0gL0NvdW50IDEgPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVu' +
    'dCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA1OTUgODQyXSAvUmVzb3VyY2VzIDw8IC9Gb250IDw8IC9GMSA0IDAgUiAvRjIgNSAw' +
    'IFIgPj4gPj4gL0NvbnRlbnRzIDYgMCBSID4+CmVuZG9iago0IDAgb2JqCjw8IC9UeXBlIC9Gb250IC9TdWJ0eXBlIC9UeXBl' +
    'MSAvQmFzZUZvbnQgL0hlbHZldGljYSA+PgplbmRvYmoKNSAwIG9iago8PCAvVHlwZSAvRm9udCAvU3VidHlwZSAvVHlwZTEg' +
    'L0Jhc2VGb250IC9Db3VyaWVyID4+CmVuZG9iago2IDAgb2JqCjw8IC9MZW5ndGggNjc1ID4+CnN0cmVhbQpCVAovRjEgMjQg' +
    'VGYgMSAwIDAgMSA1NiA3NzAgVG0gKFRpZGV2YW5uIHJ1biByZXBvcnQpIFRqCi9GMSAxMyBUZiAxIDAgMCAxIDU2IDczMCBU' +
    'bSAoSm9iOiBuaWdodGx5LWV4cG9ydCAgICBQcm9qZWN0OiBoYXJib3IpIFRqCi9GMSAxMyBUZiAxIDAgMCAxIDU2IDcwMSBU' +
    'bSAoU3RhdGU6IHN1Y2NlZWRlZCAgICBTdGFydGVkIGJ5OiBhZGEpIFRqCi9GMiAxMSBUZiAxIDAgMCAxIDU2IDY3MiBUbSAo' +
    'U3RlcCAgICAgICAgUm93cyAgICAgVG9vaykgVGoKL0YyIDExIFRmIDEgMCAwIDEgNTYgNjUyIFRtIChmZXRjaCAgICAgICAy' +
    'MTg0ICAgICAxMiBzKSBUagovRjIgMTEgVGYgMSAwIDAgMSA1NiA2MzIgVG0gKHRyYW5zZm9ybSAgIDIxODQgICAgICA4IHMp' +
    'IFRqCi9GMiAxMSBUZiAxIDAgMCAxIDU2IDYxMiBUbSAodmFsaWRhdGUgICAgMjE0NyAgICAgIDMgcykgVGoKL0YyIDExIFRm' +
    'IDEgMCAwIDEgNTYgNTkyIFRtICh1cGxvYWQgICAgICAyMTQ3ICAgICAyMSBzKSBUagovRjIgMTEgVGYgMSAwIDAgMSA1NiA1' +
    'NzIgVG0gKG5vdGlmeSAgICAgICAgIC0gICAgICAxIHMpIFRqCi9GMiAxMSBUZiAxIDAgMCAxIDU2IDU1MiBUbSAoT3V0cHV0' +
    'OiBmaWxlcy5leGFtcGxlLm9yZy9leHBvcnRzLzIwMjYtMTEtMDQuY3N2KSBUagpFVAowLjIgMC40IDAuNiBSRyAxIHcgNTYg' +
    'NzEyIG0gNTM5IDcxMiBsIFMKZW5kc3RyZWFtCmVuZG9iagp4cmVmCjAgNwowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAw' +
    'MDkgMDAwMDAgbiAKMDAwMDAwMDA1OCAwMDAwMCBuIAowMDAwMDAwMTE1IDAwMDAwIG4gCjAwMDAwMDAyNTEgMDAwMDAgbiAK' +
    'MDAwMDAwMDMyMSAwMDAwMCBuIAowMDAwMDAwMzg5IDAwMDAwIG4gCnRyYWlsZXIKPDwgL1NpemUgNyAvUm9vdCAxIDAgUiA+' +
    'PgpzdGFydHhyZWYKMTExNQolJUVPRgo='

let made: string | undefined

/** The run report as a blob URL of type `application/pdf`, made once. */
export function runReportPdf(): string {
    made ??= URL.createObjectURL(
        new Blob([Uint8Array.from(atob(RUN_REPORT_BASE64), (char) => char.charCodeAt(0))], { type: 'application/pdf' }),
    )
    return made
}
