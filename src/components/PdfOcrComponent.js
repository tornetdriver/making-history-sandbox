/**
 * PDF OCR Component
 * UI for uploading PDFs, performing OCR, and processing with JSON schema
 */

import React, { useState, useCallback } from 'react';
import { makeStyles } from '@material-ui/core/styles';
import {
  Paper,
  Typography,
  Button,
  LinearProgress,
  TextField,
  Box,
  Divider,
  Card,
  CardContent,
  Chip,
  FormControlLabel,
  Switch,
  Select,
  MenuItem,
  FormControl,
  InputLabel
} from '@material-ui/core';
import { Alert } from '@material-ui/lab';
import {
  CloudUpload as UploadIcon,
  Description as PdfIcon,
  CheckCircle as SuccessIcon,
  Error as ErrorIcon,
  GetApp as DownloadIcon
} from '@material-ui/icons';
import { useDropzone } from 'react-dropzone';
import { smartExtractText, getPdfMetadata } from '../libraries/pdfOcr';
import { processWithSchema, validateSchema, generateExampleFromSchema } from '../libraries/jsonSchemaProcessor';

const useStyles = makeStyles((theme) => ({
  root: {
    padding: theme.spacing(3),
    maxWidth: 1200,
    margin: '0 auto',
  },
  dropzone: {
    border: '2px dashed #ccc',
    borderRadius: theme.spacing(1),
    padding: theme.spacing(4),
    textAlign: 'center',
    cursor: 'pointer',
    backgroundColor: '#fafafa',
    transition: 'all 0.3s ease',
    '&:hover': {
      borderColor: theme.palette.primary.main,
      backgroundColor: '#f0f0f0',
    },
  },
  dropzoneActive: {
    borderColor: theme.palette.primary.main,
    backgroundColor: '#e3f2fd',
  },
  section: {
    marginTop: theme.spacing(3),
  },
  progressContainer: {
    marginTop: theme.spacing(2),
  },
  resultCard: {
    marginTop: theme.spacing(2),
    backgroundColor: '#f5f5f5',
  },
  jsonEditor: {
    fontFamily: 'monospace',
    fontSize: '12px',
  },
  buttonGroup: {
    display: 'flex',
    gap: theme.spacing(2),
    marginTop: theme.spacing(2),
  },
  metadata: {
    display: 'flex',
    gap: theme.spacing(1),
    flexWrap: 'wrap',
    marginTop: theme.spacing(1),
  },
}));

// Default example schema
const DEFAULT_SCHEMA = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      extractionHint: 'title'
    },
    date: {
      type: 'string',
      extractionHint: 'date'
    },
    amount: {
      type: 'number',
      extractionHint: 'amount'
    },
    description: {
      type: 'string',
      extractionHint: 'description'
    }
  },
  required: ['title']
};

const PdfOcrComponent = () => {
  const classes = useStyles();
  
  // State
  const [pdfFile, setPdfFile] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, status: '' });
  const [extractedText, setExtractedText] = useState('');
  const [extractionMethod, setExtractionMethod] = useState('');
  const [processedData, setProcessedData] = useState(null);
  const [validationResult, setValidationResult] = useState(null);
  const [schema, setSchema] = useState(JSON.stringify(DEFAULT_SCHEMA, null, 2));
  const [schemaError, setSchemaError] = useState('');
  const [forceOcr, setForceOcr] = useState(false);
  const [language, setLanguage] = useState('eng');
  const [metadata, setMetadata] = useState(null);

  // Dropzone
  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file && file.type === 'application/pdf') {
      setPdfFile(file);
      setExtractedText('');
      setProcessedData(null);
      setValidationResult(null);
      
      // Get metadata
      try {
        const meta = await getPdfMetadata(file);
        setMetadata(meta);
      } catch (error) {
        console.error('Error getting metadata:', error);
      }
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    multiple: false,
  });

  // Process PDF
  const handleProcessPdf = async () => {
    if (!pdfFile) return;

    setProcessing(true);
    setProgress({ current: 0, total: 0, status: 'Starting...' });

    try {
      // Extract text
      const result = await smartExtractText(
        pdfFile,
        (current, total, status) => {
          setProgress({ current, total, status });
        },
        language,
        forceOcr
      );

      setExtractedText(result.text);
      setExtractionMethod(result.method);

      // Process with schema if provided
      if (schema) {
        try {
          const schemaObj = JSON.parse(schema);
          const processed = processWithSchema(result.text, schemaObj);
          setProcessedData(processed.data);
          setValidationResult({
            valid: processed.valid,
            errors: processed.errors,
          });
        } catch (error) {
          setSchemaError(`Schema error: ${error.message}`);
        }
      }
    } catch (error) {
      console.error('Processing error:', error);
      setSchemaError(`Processing failed: ${error.message}`);
    } finally {
      setProcessing(false);
    }
  };

  // Validate schema
  const handleValidateSchema = () => {
    try {
      const schemaObj = JSON.parse(schema);
      setSchemaError('');
      
      if (processedData) {
        const result = validateSchema(processedData, schemaObj);
        setValidationResult(result);
      }
    } catch (error) {
      setSchemaError(`Invalid JSON schema: ${error.message}`);
    }
  };

  // Download results
  const handleDownloadJson = () => {
    const dataStr = JSON.stringify(processedData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'extracted-data.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadText = () => {
    const dataBlob = new Blob([extractedText], { type: 'text/plain' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'extracted-text.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Paper className={classes.root}>
      <Typography variant="h4" gutterBottom>
        PDF OCR & JSON Schema Processor
      </Typography>
      <Typography variant="body2" color="textSecondary" paragraph>
        Upload a PDF file to extract text using OCR and process it according to a JSON schema
      </Typography>

      {/* File Upload */}
      <div
        {...getRootProps()}
        className={`${classes.dropzone} ${isDragActive ? classes.dropzoneActive : ''}`}
      >
        <input {...getInputProps()} />
        <UploadIcon style={{ fontSize: 48, color: '#999' }} />
        <Typography variant="h6">
          {pdfFile ? pdfFile.name : 'Drop PDF file here or click to select'}
        </Typography>
        {pdfFile && (
          <Box className={classes.metadata}>
            <Chip icon={<PdfIcon />} label={`${(pdfFile.size / 1024).toFixed(2)} KB`} size="small" />
            {metadata && <Chip label={`${metadata.numPages} pages`} size="small" />}
          </Box>
        )}
      </div>

      {/* Options */}
      {pdfFile && (
        <Box className={classes.section}>
          <Typography variant="h6" gutterBottom>
            Processing Options
          </Typography>
          <Box display="flex" gap={2} alignItems="center">
            <FormControlLabel
              control={
                <Switch
                  checked={forceOcr}
                  onChange={(e) => setForceOcr(e.target.checked)}
                  color="primary"
                />
              }
              label="Force OCR (for scanned documents)"
            />
            <FormControl variant="outlined" size="small" style={{ minWidth: 150 }}>
              <InputLabel>Language</InputLabel>
              <Select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                label="Language"
              >
                <MenuItem value="eng">English</MenuItem>
                <MenuItem value="tur">Turkish</MenuItem>
                <MenuItem value="fra">French</MenuItem>
                <MenuItem value="deu">German</MenuItem>
                <MenuItem value="spa">Spanish</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </Box>
      )}

      {/* JSON Schema Editor */}
      <Box className={classes.section}>
        <Typography variant="h6" gutterBottom>
          JSON Schema
        </Typography>
        <TextField
          fullWidth
          multiline
          rows={12}
          variant="outlined"
          value={schema}
          onChange={(e) => setSchema(e.target.value)}
          className={classes.jsonEditor}
          placeholder="Enter JSON schema..."
        />
        {schemaError && (
          <Alert severity="error" style={{ marginTop: 8 }}>
            {schemaError}
          </Alert>
        )}
        <Box className={classes.buttonGroup}>
          <Button
            variant="outlined"
            onClick={handleValidateSchema}
            disabled={!schema}
          >
            Validate Schema
          </Button>
          <Button
            variant="outlined"
            onClick={() => setSchema(JSON.stringify(DEFAULT_SCHEMA, null, 2))}
          >
            Load Example Schema
          </Button>
        </Box>
      </Box>

      {/* Process Button */}
      {pdfFile && (
        <Box className={classes.buttonGroup}>
          <Button
            variant="contained"
            color="primary"
            size="large"
            onClick={handleProcessPdf}
            disabled={processing}
            startIcon={<PdfIcon />}
          >
            {processing ? 'Processing...' : 'Process PDF'}
          </Button>
        </Box>
      )}

      {/* Progress */}
      {processing && (
        <Box className={classes.progressContainer}>
          <Typography variant="body2" gutterBottom>
            {progress.status} - Page {progress.current} of {progress.total}
          </Typography>
          <LinearProgress
            variant="determinate"
            value={(progress.current / progress.total) * 100}
          />
        </Box>
      )}

      {/* Results */}
      {extractedText && (
        <Box className={classes.section}>
          <Divider style={{ margin: '24px 0' }} />
          <Typography variant="h6" gutterBottom>
            Extraction Results
          </Typography>
          <Chip
            label={`Method: ${extractionMethod === 'ocr' ? 'OCR' : 'Text Extraction'}`}
            color="primary"
            size="small"
            style={{ marginBottom: 16 }}
          />

          {/* Extracted Text */}
          <Card className={classes.resultCard}>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="subtitle1" gutterBottom>
                  Extracted Text
                </Typography>
                <Button
                  size="small"
                  startIcon={<DownloadIcon />}
                  onClick={handleDownloadText}
                >
                  Download
                </Button>
              </Box>
              <TextField
                fullWidth
                multiline
                rows={8}
                variant="outlined"
                value={extractedText}
                InputProps={{ readOnly: true }}
                className={classes.jsonEditor}
              />
            </CardContent>
          </Card>

          {/* Processed Data */}
          {processedData && (
            <Card className={classes.resultCard}>
              <CardContent>
                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <Typography variant="subtitle1" gutterBottom>
                    Processed Data (JSON)
                  </Typography>
                  <Button
                    size="small"
                    startIcon={<DownloadIcon />}
                    onClick={handleDownloadJson}
                  >
                    Download JSON
                  </Button>
                </Box>
                <TextField
                  fullWidth
                  multiline
                  rows={10}
                  variant="outlined"
                  value={JSON.stringify(processedData, null, 2)}
                  InputProps={{ readOnly: true }}
                  className={classes.jsonEditor}
                />
              </CardContent>
            </Card>
          )}

          {/* Validation Result */}
          {validationResult && (
            <Alert
              severity={validationResult.valid ? 'success' : 'error'}
              icon={validationResult.valid ? <SuccessIcon /> : <ErrorIcon />}
              style={{ marginTop: 16 }}
            >
              <Typography variant="subtitle2">
                {validationResult.valid
                  ? 'Data is valid according to schema'
                  : 'Validation errors:'}
              </Typography>
              {!validationResult.valid && validationResult.errors && (
                <ul style={{ margin: '8px 0 0 0', paddingLeft: 20 }}>
                  {validationResult.errors.map((error, idx) => (
                    <li key={idx}>
                      {error.instancePath || 'root'}: {error.message}
                    </li>
                  ))}
                </ul>
              )}
            </Alert>
          )}
        </Box>
      )}
    </Paper>
  );
};

export default PdfOcrComponent;
