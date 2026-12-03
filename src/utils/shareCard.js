/**
 * Share card output. The card is a fixed-size DOM node (ShareCard.js) kept
 * off screen; this module turns it into a PNG and saves or shares it.
 * Everything happens in the browser.
 */

export const CARD_SIZES = {
  story: { width: 1080, height: 1920, label: 'Story', ratio: '9:16' },
  feed: { width: 1080, height: 1350, label: 'Feed', ratio: '4:5' },
};

const waitForImages = (node) =>
  Promise.all(
    Array.from(node.querySelectorAll('img')).map((img) =>
      img.complete ? Promise.resolve() : new Promise((resolve) => {
        img.addEventListener('load', resolve, { once: true });
        img.addEventListener('error', resolve, { once: true });
      })
    )
  );

/** Render the card node to a PNG blob at its exact pixel size. */
export const renderCard = async (node, format) => {
  const { width, height } = CARD_SIZES[format];
  await waitForImages(node);
  const html2canvas = (await import('html2canvas')).default;
  const canvas = await html2canvas(node, {
    width,
    height,
    scale: 1,
    useCORS: true,
    logging: false,
    backgroundColor: '#121212',
    // The live node sits off screen; move the clone into view before drawing.
    onclone: (doc) => {
      const clone = doc.querySelector(`[data-share-card="${format}"]`);
      if (clone?.parentElement) {
        clone.parentElement.style.left = '0px';
        clone.parentElement.style.top = '0px';
      }
    },
  });
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not create the image'))), 'image/png')
  );
};

export const saveBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/**
 * Phones with a share sheet that accepts files get "Post". Desktop saves only
 * (a product decision), even where the desktop browser could share files.
 */
export const canPostFiles = () => {
  try {
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    const probe = new File([new Blob(['x'], { type: 'image/png' })], 'probe.png', { type: 'image/png' });
    return Boolean(coarse && navigator.canShare?.({ files: [probe] }));
  } catch {
    return false;
  }
};

export const postBlob = async (blob, filename, text) => {
  const file = new File([blob], filename, { type: 'image/png' });
  await navigator.share({ files: [file], text });
};
