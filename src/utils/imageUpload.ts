export async function readSignatureImageFile(file: File): Promise<string> {
  const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Format berkas harus berupa gambar PNG atau JPG/JPEG.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca berkas gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.readAsDataURL(file);
  });

  // Resize oversized photos/scans to keep localStorage fast while preserving PNG transparency
  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxWidth = 800;
      const maxHeight = 450;
      if (img.width <= maxWidth && img.height <= maxHeight && file.size <= 350 * 1024) {
        resolve(dataUrl);
        return;
      }

      const ratio = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
      const targetWidth = Math.max(1, Math.round(img.width * ratio));
      const targetHeight = Math.max(1, Math.round(img.height * ratio));

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }

      ctx.clearRect(0, 0, targetWidth, targetHeight);
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      resolve(
        outputMime === 'image/png'
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL('image/jpeg', 0.88)
      );
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
