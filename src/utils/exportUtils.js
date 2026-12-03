/**
 * Export utilities for PDF and image generation
 * Uses html2canvas + jsPDF (already in dependencies)
 */

export const exportAsImage = async (elementId, filename = 'imdb-wrapped.png') => {
  try {
    const element = document.getElementById(elementId);
    if (!element) throw new Error(`Element with id "${elementId}" not found`);

    // Dynamic import to reduce bundle size
    const html2canvas = (await import('html2canvas')).default;

    // Simple approach: just capture what's on screen with minimal settings
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      logging: false,
      removeContainer: false,
    });

    // Download the canvas as PNG
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (error) {
    console.error('Image export error:', error.message);
    throw error;
  }
};

const PDF_BACKGROUND = '#1f1f1f';

/**
 * PDF export: each top-level section of the report is captured on its own
 * and placed on A4 pages, so page breaks fall between sections, not through
 * cards or posters. A section taller than a page is split across pages.
 */
export const exportAsPDF = async (elementId, filename = 'imdb-wrapped.pdf') => {
  try {
    const element = document.getElementById(elementId);
    if (!element) throw new Error(`Element with id "${elementId}" not found`);

    const html2canvas = (await import('html2canvas')).default;
    const { jsPDF } = await import('jspdf');

    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 10;
    const contentWidth = pageWidth - margin * 2;
    const contentHeight = pageHeight - margin * 2;
    const gap = 6;

    // Blocks to place: the report's sections, but a section taller than a
    // page is replaced by its own children (e.g. each stats block).
    const mmPerPx = contentWidth / element.offsetWidth;
    const visible = (node) => !node.hasAttribute('data-html2canvas-ignore') && node.offsetHeight > 0;
    const sections = Array.from(element.children)
      .filter(visible)
      .flatMap((child) =>
        child.offsetHeight * mmPerPx > contentHeight && child.children.length > 1
          ? Array.from(child.children).filter(visible)
          : [child]
      );

    const paintBackground = () => {
      pdf.setFillColor(PDF_BACKGROUND);
      pdf.rect(0, 0, pageWidth, pageHeight, 'F');
    };

    paintBackground();
    let cursor = margin;

    for (const section of sections) {
      // eslint-disable-next-line no-await-in-loop
      const canvas = await html2canvas(section, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: PDF_BACKGROUND,
      });
      // Keep each block's on-screen width, centered on the page.
      const w = Math.min(contentWidth, section.offsetWidth * mmPerPx);
      const x = margin + (contentWidth - w) / 2;
      const imgHeight = (canvas.height * w) / canvas.width;

      if (imgHeight <= contentHeight) {
        // Start a new page when the section does not fit in the space left.
        if (cursor > margin && cursor + imgHeight > pageHeight - margin) {
          pdf.addPage();
          paintBackground();
          cursor = margin;
        }
        pdf.addImage(canvas.toDataURL('image/png'), 'PNG', x, cursor, w, imgHeight);
        cursor += imgHeight + gap;
      } else {
        // Taller than a page: give it fresh pages and slice it.
        if (cursor > margin) {
          pdf.addPage();
          paintBackground();
        }
        const sliceHeightPx = Math.floor((contentHeight * canvas.width) / w);
        for (let y = 0; y < canvas.height; y += sliceHeightPx) {
          const slice = document.createElement('canvas');
          slice.width = canvas.width;
          slice.height = Math.min(sliceHeightPx, canvas.height - y);
          slice.getContext('2d').drawImage(canvas, 0, -y);
          if (y > 0) {
            pdf.addPage();
            paintBackground();
          }
          const h = (slice.height * w) / slice.width;
          pdf.addImage(slice.toDataURL('image/png'), 'PNG', x, margin, w, h);
          cursor = margin + h + gap;
        }
      }
    }

    pdf.save(filename);
  } catch (error) {
    console.error('PDF export error:', error.message);
    throw error;
  }
};

export const shareOnTwitter = (text, url = window.location.href) => {
  const encodedText = encodeURIComponent(text);
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodeURIComponent(url)}`;
  window.open(twitterUrl, '_blank', 'width=550,height=420');
};

export const shareOnLinkedIn = (text, url = window.location.href) => {
  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
  window.open(linkedInUrl, '_blank', 'width=550,height=420');
};
