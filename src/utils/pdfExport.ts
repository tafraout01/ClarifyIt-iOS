import { jsPDF } from 'jspdf'

/**
 * Export transcribed text to PDF and share/download it
 * @param text - The transcribed text content
 * @param filename - The filename for the PDF (without .pdf extension)
 */
export async function exportTranscriptionToPDF(text: string, filename: string = 'transcription') {
  if (!text || !text.trim()) {
    throw new Error('No transcription text available to export')
  }

  // Create PDF document
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  })

  // Set up PDF styling
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const margin = 20
  const maxWidth = pageWidth - 2 * margin
  const lineHeight = 7
  const fontSize = 11

  pdf.setFontSize(16)
  pdf.setFont('helvetica', 'bold')
  
  // Title
  const title = 'Audio Transcription'
  pdf.text(title, margin, margin)

  // Date
  pdf.setFontSize(10)
  pdf.setFont('helvetica', 'normal')
  const date = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
  pdf.text(`Generated on: ${date}`, margin, margin + 8)

  // Project name or filename
  if (filename && filename !== 'transcription') {
    pdf.text(`Project: ${filename}`, margin, margin + 14)
  }

  // Transcription content
  pdf.setFontSize(fontSize)
  let y = margin + 24
  const lines = pdf.splitTextToSize(text.trim(), maxWidth)
  
  for (const line of lines) {
    // Check if we need a new page
    if (y + lineHeight > pageHeight - margin) {
      pdf.addPage()
      y = margin
    }
    pdf.text(line, margin, y)
    y += lineHeight
  }

  // Generate PDF blob
  const pdfBlob = pdf.output('blob')
  const pdfFileName = `${filename}_Transcription.pdf`
  const pdfFile = new File([pdfBlob], pdfFileName, { type: 'application/pdf' })

  // Try Web Share API first (works on iOS Safari and modern browsers with file sharing support)
  if (navigator.share && navigator.canShare) {
    try {
      // Check if files can be shared
      if (navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          title: pdfFileName,
          text: 'Audio transcription PDF',
          files: [pdfFile],
        })
        console.log('[PDF Export] PDF shared successfully via Web Share API')
        return
      }
    } catch (error: any) {
      // If share was cancelled (AbortError), don't show error
      if (error.name === 'AbortError') {
        console.log('[PDF Export] Share cancelled by user')
        return
      }
      // If share failed, fall back to download
      console.warn('[PDF Export] Web Share API failed, falling back to download:', error)
    }
  }

  // Fallback: download the file
  // On iOS, downloading opens the share sheet automatically
  // On web, it downloads directly to user's Downloads folder
  downloadPDF(pdfBlob, pdfFileName)
}

/**
 * Download PDF file
 */
function downloadPDF(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
  console.log('[PDF Export] PDF downloaded successfully:', filename)
}

