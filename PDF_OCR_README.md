# PDF OCR & JSON Schema Processor

## Overview

This feature allows you to extract text from PDF files using OCR (Optical Character Recognition) and process the extracted text according to a JSON schema. It's useful for extracting structured data from invoices, forms, receipts, and other documents.

## Features

- **Smart Text Extraction**: Automatically tries native PDF text extraction first, falls back to OCR if needed
- **OCR Support**: Uses Tesseract.js for browser-based OCR processing
- **Multi-language Support**: Supports English, Turkish, French, German, Spanish, and more
- **JSON Schema Validation**: Validate extracted data against custom JSON schemas
- **Schema-based Parsing**: Automatically parse text into structured JSON based on schema hints
- **Export Options**: Download extracted text or processed JSON data

## How to Use

### 1. Access the Plugin

1. Start the application: `npm start`
2. Open the plugin menu on the right side
3. Find and expand "PDF OCR Processor"

### 2. Upload a PDF

- Drag and drop a PDF file into the upload area, or
- Click the upload area to select a file from your computer

### 3. Configure Processing Options

- **Force OCR**: Enable this for scanned documents without embedded text
- **Language**: Select the language of your document (default: English)

### 4. Define JSON Schema

The JSON schema defines the structure of data you want to extract. You can:

- Use the default example schema
- Load a pre-defined schema (Invoice or Form)
- Write your own custom schema

#### Schema Structure

```json
{
  "type": "object",
  "properties": {
    "fieldName": {
      "type": "string",
      "extractionHint": "keyword to search for"
    }
  },
  "required": ["fieldName"]
}
```

#### Extraction Hints

Use `extractionHint` to help the parser find specific fields:

```json
{
  "invoiceNumber": {
    "type": "string",
    "extractionHint": "invoice number"
  },
  "totalAmount": {
    "type": "number",
    "extractionHint": "total"
  }
}
```

#### Pattern Matching

Use regex patterns for more precise extraction:

```json
{
  "email": {
    "type": "string",
    "pattern": "[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}"
  }
}
```

### 5. Process the PDF

Click "Process PDF" to start extraction. The progress bar will show:
- Current page being processed
- Total number of pages
- Processing status

### 6. Review Results

After processing, you'll see:

- **Extraction Method**: Whether text extraction or OCR was used
- **Extracted Text**: Raw text extracted from the PDF
- **Processed Data**: Structured JSON data based on your schema
- **Validation Result**: Whether the data matches your schema

### 7. Export Data

- **Download Text**: Save the raw extracted text as a .txt file
- **Download JSON**: Save the structured data as a .json file

## Example Schemas

### Invoice Schema

```json
{
  "type": "object",
  "properties": {
    "invoiceNumber": {
      "type": "string",
      "extractionHint": "invoice number"
    },
    "invoiceDate": {
      "type": "string",
      "extractionHint": "date"
    },
    "totalAmount": {
      "type": "number",
      "extractionHint": "total"
    },
    "vendorName": {
      "type": "string",
      "extractionHint": "vendor"
    }
  },
  "required": ["invoiceNumber", "totalAmount"]
}
```

### Form Schema

```json
{
  "type": "object",
  "properties": {
    "firstName": {
      "type": "string",
      "extractionHint": "first name"
    },
    "lastName": {
      "type": "string",
      "extractionHint": "last name"
    },
    "email": {
      "type": "string",
      "extractionHint": "email"
    },
    "phone": {
      "type": "string",
      "extractionHint": "phone"
    }
  },
  "required": ["firstName", "lastName"]
}
```

## Technical Details

### Libraries Used

- **pdfjs-dist**: Mozilla's PDF.js library for PDF parsing
- **tesseract.js**: Browser-based OCR engine
- **ajv**: JSON schema validator

### Processing Flow

1. PDF file is loaded and metadata is extracted
2. Smart extraction attempts native text extraction first
3. If text is insufficient, OCR is performed on each page
4. Extracted text is parsed according to JSON schema
5. Data is validated against schema
6. Results are displayed with validation status

### Supported Data Types

- `string`: Text fields
- `number`: Numeric values (automatically parsed)
- `integer`: Whole numbers
- `boolean`: True/false values
- `array`: Lists of items
- `object`: Nested structures

## Tips for Best Results

1. **Use High-Quality PDFs**: Better quality = better OCR results
2. **Provide Clear Extraction Hints**: Use keywords that appear near the data you want
3. **Test Your Schema**: Start with a simple schema and refine it
4. **Force OCR for Scanned Documents**: Enable "Force OCR" for image-based PDFs
5. **Select Correct Language**: Choose the document's language for better accuracy

## Troubleshooting

### OCR is slow
- OCR processing can take time, especially for multi-page documents
- Consider using native text extraction when possible (disable Force OCR)

### Data not extracted correctly
- Check your extraction hints match the actual text in the PDF
- Try using regex patterns for more precise matching
- Review the raw extracted text to see what's available

### Validation errors
- Ensure required fields are present in the PDF
- Check that data types match (e.g., numbers vs strings)
- Review the validation error messages for specific issues

## API Reference

### PDF OCR Library (`src/libraries/pdfOcr.js`)

```javascript
import { smartExtractText, getPdfMetadata } from '../libraries/pdfOcr';

// Extract text from PDF
const result = await smartExtractText(file, onProgress, language, forceOcr);
// Returns: { text, method: 'extraction' | 'ocr' }

// Get PDF metadata
const metadata = await getPdfMetadata(file);
// Returns: { numPages, info, metadata }
```

### JSON Schema Processor (`src/libraries/jsonSchemaProcessor.js`)

```javascript
import { processWithSchema, validateSchema } from '../libraries/jsonSchemaProcessor';

// Process text with schema
const result = processWithSchema(text, schema, options);
// Returns: { data, valid, errors, rawText }

// Validate data against schema
const validation = validateSchema(data, schema);
// Returns: { valid, errors }
```

## Future Enhancements

- Support for more languages
- Table extraction
- Image extraction from PDFs
- Batch processing multiple PDFs
- Custom parsing rules
- AI-powered field detection

## License

This feature is part of the Making History Sandbox project.
