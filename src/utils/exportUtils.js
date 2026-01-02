/**
 * Export utilities for PDF and image generation
 * Uses html2canvas + jsPDF (already in dependencies)
 */

export const exportAsImage = async (elementId, filename = 'imdb-wrapped.png') => {
  try {
    const element = document.getElementById(elementId);
    if (!element) throw new Error('Element not found');

    // Dynamic import to reduce bundle size
    const html2canvas = (await import('html2canvas')).default;
    const canvas = await html2canvas(element, {
      backgroundColor: '#1a1a1a',
      scale: 2,
      logging: false,
    });

    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = filename;
    link.click();
  } catch (error) {
    console.error('Image export error:', error);
    throw error;
  }
};

export const exportAsPDF = async (elementId, filename = 'imdb-wrapped.pdf') => {
  try {
    const element = document.getElementById(elementId);
    if (!element) throw new Error('Element not found');

    // Import both dependencies
    const html2canvas = (await import('html2canvas')).default;
    const jsPDF = (await import('jspdf')).jsPDF;

    // Step 1: Convert element to canvas
    const canvas = await html2canvas(element, {
      backgroundColor: '#1a1a1a',
      scale: 2,
      logging: false,
    });

    // Step 2: Get canvas dimensions
    const imgData = canvas.toDataURL('image/png');
    const imgWidth = 210; // A4 width in mm
    const pageHeight = 295; // A4 height in mm
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    let heightLeft = imgHeight;

    // Step 3: Create PDF
    const pdf = new jsPDF('p', 'mm', 'a4');
    let position = 0;

    // Step 4: Add image pages
    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft >= 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    // Step 5: Save
    pdf.save(filename);
  } catch (error) {
    console.error('PDF export error:', error);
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
