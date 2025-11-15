/**
 * PDF OCR Library
 * Handles PDF loading, text extraction, and OCR processing
 */

import * as pdfjsLib from 'pdfjs-dist';
import { createWorker } from 'tesseract.js';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

/**
 * Extract text from PDF using native PDF text extraction
 * @param {File} file - PDF file to process
 * @param {Function} onProgress - Progress callback (page, totalPages)
 * @returns {Promise<string>} Extracted text
 */
export async function extractTextFromPdf(file, onProgress = null) {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const numPages = pdf.numPages;
    let fullText = '';

    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map(item => item.str).join(' ');
      fullText += pageText + '\n\n';

      if (onProgress) {
        onProgress(pageNum, numPages);
      }
    }

    return fullText.trim();
  } catch (error) {
    console.error('Error extracting text from PDF:', error);
    throw new Error(`PDF text extraction failed: ${error.message}`);
  }
}

/**
 * Perform OCR on PDF pages (for scanned documents)
 * @param {File} file - PDF file to process
 * @param {Function} onProgress - Progress callback (page, totalPages, status)
 * @param {string} language - OCR language (default: 'eng')
 * @returns {Promise<string>} OCR extracted text
 */
export async function performOcrOnPdf(file, onProgress = null, language = 'eng') {
  let worker = null;
  
  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const numPages = pdf.numPages;
    let fullText = '';

    // Create Tesseract worker
    worker = await createWorker(language);

    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      if (onProgress) {
        onProgress(pageNum, numPages, 'Rendering page...');
      }

      // Render page to canvas
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 2.0 }); // Higher scale for better OCR
      
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      await page.render({
        canvasContext: context,
        viewport: viewport
      }).promise;

      if (onProgress) {
        onProgress(pageNum, numPages, 'Performing OCR...');
      }

      // Perform OCR on canvas
      const { data: { text } } = await worker.recognize(canvas);
      fullText += text + '\n\n';

      if (onProgress) {
        onProgress(pageNum, numPages, 'Completed');
      }
    }

    await worker.terminate();
    return fullText.trim();
  } catch (error) {
    if (worker) {
      await worker.terminate();
    }
    console.error('Error performing OCR on PDF:', error);
    throw new Error(`PDF OCR failed: ${error.message}`);
  }
}

/**
 * Smart PDF text extraction - tries native extraction first, falls back to OCR if needed
 * @param {File} file - PDF file to process
 * @param {Function} onProgress - Progress callback
 * @param {string} language - OCR language (default: 'eng')
 * @param {boolean} forceOcr - Force OCR even if text extraction works
 * @returns {Promise<Object>} { text, method: 'extraction' | 'ocr' }
 */
export async function smartExtractText(file, onProgress = null, language = 'eng', forceOcr = false) {
  try {
    if (!forceOcr) {
      if (onProgress) {
        onProgress(0, 1, 'Attempting text extraction...');
      }

      const extractedText = await extractTextFromPdf(file, (page, total) => {
        if (onProgress) {
          onProgress(page, total, 'Extracting text...');
        }
      });

      // Check if extracted text is meaningful (more than just whitespace)
      if (extractedText && extractedText.trim().length > 50) {
        return {
          text: extractedText,
          method: 'extraction'
        };
      }
    }

    // Fall back to OCR
    if (onProgress) {
      onProgress(0, 1, 'Text extraction insufficient, using OCR...');
    }

    const ocrText = await performOcrOnPdf(file, onProgress, language);
    return {
      text: ocrText,
      method: 'ocr'
    };
  } catch (error) {
    console.error('Error in smart text extraction:', error);
    throw error;
  }
}

/**
 * Get PDF metadata
 * @param {File} file - PDF file
 * @returns {Promise<Object>} PDF metadata
 */
export async function getPdfMetadata(file) {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const metadata = await pdf.getMetadata();
    
    return {
      numPages: pdf.numPages,
      info: metadata.info,
      metadata: metadata.metadata
    };
  } catch (error) {
    console.error('Error getting PDF metadata:', error);
    throw new Error(`Failed to get PDF metadata: ${error.message}`);
  }
}

export default {
  extractTextFromPdf,
  performOcrOnPdf,
  smartExtractText,
  getPdfMetadata
};
