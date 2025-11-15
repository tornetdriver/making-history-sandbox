/**
 * PDF OCR Plugin
 * Integrates PDF OCR functionality into the application plugin system
 */

import React from 'react';
import PdfOcrComponent from '../components/PdfOcrComponent';

// Initialize plugin state
const initState = (scenarioData) => {
  return {
    pdfFile: null,
    extractedText: '',
    processedData: null,
  };
};

// Plugin dictionary following the app's plugin structure
const PdfOcrPluginDict = {
  component: PdfOcrComponent,
  initState: initState,
  help: 'Extract text from PDF files using OCR and process with JSON schema. Upload a PDF, configure the JSON schema, and extract structured data.',
  functions: {
    // No special functions needed for this plugin
  }
};

export default PdfOcrPluginDict;
