/**
 * Export utilities for PDF and image generation
 * Uses html2canvas + jsPDF (already in dependencies)
 * Fixes brightness issues by removing box-shadows and using precise color settings
 */

export const exportAsImage = async (elementId, filename = 'imdb-wrapped.png') => {
  try {
    const element = document.getElementById(elementId);
    if (!element) throw new Error(`Element with id "${elementId}" not found`);

    // Clone the element and detach it from DOM to avoid selector issues
    const clone = element.cloneNode(true);
    // Remove any IDs that might cause conflicts
    clone.removeAttribute('id');
    clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));

    // CRITICAL: Remove box-shadows to prevent grey/blown out areas
    clone.querySelectorAll('*').forEach(el => {
      el.style.boxShadow = 'none !important';
      el.style.filter = 'none';
      el.style.textShadow = 'none !important';
    });

    // Create a temporary container (not added to DOM)
    const exportContainer = document.createElement('div');
    exportContainer.style.cssText = `
      position: fixed;
      top: -9999px;
      left: -9999px;
      width: auto;
      background: #1a1a1a;
      color: #ffffff;
      padding: 40px;
      border-radius: 8px;
      z-index: -1;
    `;
    exportContainer.appendChild(clone);
    document.body.appendChild(exportContainer);

    try {
      // Dynamic import to reduce bundle size
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(exportContainer, {
        backgroundColor: '#1a1a1a',
        scale: 2,
        logging: false,
        useCORS: true,
        allowTaint: true,
        windowWidth: exportContainer.offsetWidth,
        windowHeight: exportContainer.offsetHeight,
        // Ensure accurate color rendering
        imageTimeout: 0,
        removeContainer: true,
      });

      // Convert to data URL and download
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = filename;
      link.click();
    } finally {
      // Clean up the temporary container
      document.body.removeChild(exportContainer);
    }
  } catch (error) {
    console.error('Image export error:', error.message);
    throw error;
  }
};

export const exportAsPDF = async (elementId, filename = 'imdb-wrapped.pdf') => {
  try {
    const element = document.getElementById(elementId);
    if (!element) throw new Error(`Element with id "${elementId}" not found`);

    // Clone the element and detach it from DOM
    const clone = element.cloneNode(true);
    // Remove any IDs that might cause conflicts
    clone.removeAttribute('id');
    clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));

    // CRITICAL: Remove box-shadows and filters to prevent grey/blown out areas
    clone.querySelectorAll('*').forEach(el => {
      el.style.boxShadow = 'none !important';
      el.style.filter = 'none';
      el.style.textShadow = 'none !important';
    });

    // Fix text color for exports
    clone.querySelectorAll('*').forEach(el => {
      const computedStyle = window.getComputedStyle(el);
      // Force readable colors for exports
      if (
        computedStyle.color === 'rgba(0, 0, 0, 0)' ||
        computedStyle.color === 'transparent' ||
        !computedStyle.color
      ) {
        el.style.color = '#ffffff';
      }
    });

    // Create a temporary container (not added to DOM)
    const exportContainer = document.createElement('div');
    exportContainer.style.cssText = `
      position: fixed;
      top: -9999px;
      left: -9999px;
      width: auto;
      background: #1a1a1a;
      color: #ffffff;
      padding: 40px;
      z-index: -1;
    `;
    exportContainer.appendChild(clone);
    document.body.appendChild(exportContainer);

    try {
      // Import both dependencies
      const html2canvas = (await import('html2canvas')).default;
      const jsPDF = (await import('jspdf')).jsPDF;

      // Step 1: Convert element to canvas
      const canvas = await html2canvas(exportContainer, {
        backgroundColor: '#1a1a1a',
        scale: 2,
        logging: false,
        useCORS: true,
        allowTaint: true,
        windowWidth: exportContainer.offsetWidth,
        windowHeight: exportContainer.offsetHeight,
        imageTimeout: 0,
        removeContainer: true,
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
    } finally {
      // Clean up the temporary container
      document.body.removeChild(exportContainer);
    }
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
