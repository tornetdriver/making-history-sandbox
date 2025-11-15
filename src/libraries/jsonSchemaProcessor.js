/**
 * JSON Schema Processor
 * Handles JSON schema validation and data transformation
 */

import Ajv from 'ajv';

/**
 * Create AJV validator instance
 */
const ajv = new Ajv({
  allErrors: true,
  verbose: true,
  strict: false
});

/**
 * Validate data against JSON schema
 * @param {Object} data - Data to validate
 * @param {Object} schema - JSON schema
 * @returns {Object} { valid: boolean, errors: array }
 */
export function validateSchema(data, schema) {
  try {
    const validate = ajv.compile(schema);
    const valid = validate(data);
    
    return {
      valid,
      errors: valid ? [] : validate.errors
    };
  } catch (error) {
    console.error('Schema validation error:', error);
    return {
      valid: false,
      errors: [{ message: `Schema validation failed: ${error.message}` }]
    };
  }
}

/**
 * Parse text into structured data based on schema
 * This is a basic implementation that can be extended based on specific needs
 * @param {string} text - Extracted text from PDF
 * @param {Object} schema - JSON schema defining expected structure
 * @param {Object} options - Parsing options
 * @returns {Object} Parsed data object
 */
export function parseTextToSchema(text, schema, options = {}) {
  const {
    delimiter = '\n',
    keyValueSeparator = ':',
    trimValues = true
  } = options;

  try {
    const result = {};
    const lines = text.split(delimiter).filter(line => line.trim());

    // Get schema properties
    const properties = schema.properties || {};

    // Simple key-value parsing
    for (const line of lines) {
      if (line.includes(keyValueSeparator)) {
        const [key, ...valueParts] = line.split(keyValueSeparator);
        const cleanKey = key.trim().toLowerCase().replace(/\s+/g, '_');
        let value = valueParts.join(keyValueSeparator);
        
        if (trimValues) {
          value = value.trim();
        }

        // Find matching property in schema
        for (const [propKey, propSchema] of Object.entries(properties)) {
          const propKeyLower = propKey.toLowerCase();
          
          if (cleanKey.includes(propKeyLower) || propKeyLower.includes(cleanKey)) {
            // Type conversion based on schema
            if (propSchema.type === 'number' || propSchema.type === 'integer') {
              const num = parseFloat(value);
              if (!isNaN(num)) {
                result[propKey] = propSchema.type === 'integer' ? Math.floor(num) : num;
              }
            } else if (propSchema.type === 'boolean') {
              result[propKey] = ['true', 'yes', '1', 'on'].includes(value.toLowerCase());
            } else if (propSchema.type === 'array') {
              result[propKey] = value.split(',').map(v => v.trim());
            } else {
              result[propKey] = value;
            }
            break;
          }
        }
      }
    }

    return result;
  } catch (error) {
    console.error('Error parsing text to schema:', error);
    throw new Error(`Text parsing failed: ${error.message}`);
  }
}

/**
 * Extract structured data using regex patterns defined in schema
 * @param {string} text - Extracted text
 * @param {Object} schema - Schema with custom extraction patterns
 * @returns {Object} Extracted data
 */
export function extractWithPatterns(text, schema) {
  try {
    const result = {};
    const properties = schema.properties || {};

    for (const [key, propSchema] of Object.entries(properties)) {
      // Check if property has a custom pattern
      if (propSchema.pattern) {
        const regex = new RegExp(propSchema.pattern, 'gi');
        const matches = text.match(regex);
        
        if (matches) {
          if (propSchema.type === 'array') {
            result[key] = matches;
          } else {
            result[key] = matches[0];
          }
        }
      }

      // Check for custom extraction hint
      if (propSchema.extractionHint) {
        const hint = propSchema.extractionHint;
        const lines = text.split('\n');
        
        for (const line of lines) {
          if (line.toLowerCase().includes(hint.toLowerCase())) {
            const parts = line.split(/[:=]/);
            if (parts.length > 1) {
              result[key] = parts.slice(1).join(':').trim();
            }
          }
        }
      }
    }

    return result;
  } catch (error) {
    console.error('Error extracting with patterns:', error);
    throw new Error(`Pattern extraction failed: ${error.message}`);
  }
}

/**
 * Process PDF text with schema - combines parsing and validation
 * @param {string} text - Extracted text from PDF
 * @param {Object} schema - JSON schema
 * @param {Object} options - Processing options
 * @returns {Object} { data, valid, errors }
 */
export function processWithSchema(text, schema, options = {}) {
  try {
    // First try pattern-based extraction if patterns are defined
    let data = extractWithPatterns(text, schema);
    
    // If no patterns or insufficient data, try key-value parsing
    if (Object.keys(data).length === 0) {
      data = parseTextToSchema(text, schema, options);
    }

    // Validate against schema
    const validation = validateSchema(data, schema);

    return {
      data,
      valid: validation.valid,
      errors: validation.errors,
      rawText: text
    };
  } catch (error) {
    console.error('Error processing with schema:', error);
    return {
      data: {},
      valid: false,
      errors: [{ message: error.message }],
      rawText: text
    };
  }
}

/**
 * Generate example data from schema
 * @param {Object} schema - JSON schema
 * @returns {Object} Example data object
 */
export function generateExampleFromSchema(schema) {
  const example = {};
  const properties = schema.properties || {};

  for (const [key, propSchema] of Object.entries(properties)) {
    switch (propSchema.type) {
      case 'string':
        example[key] = propSchema.example || `Example ${key}`;
        break;
      case 'number':
      case 'integer':
        example[key] = propSchema.example || 0;
        break;
      case 'boolean':
        example[key] = propSchema.example || false;
        break;
      case 'array':
        example[key] = propSchema.example || [];
        break;
      case 'object':
        example[key] = propSchema.example || {};
        break;
      default:
        example[key] = null;
    }
  }

  return example;
}

export default {
  validateSchema,
  parseTextToSchema,
  extractWithPatterns,
  processWithSchema,
  generateExampleFromSchema
};
