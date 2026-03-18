export const validators = {
    required(value, fieldName = 'Field') {
        if (!value || value.trim() === '') {
            return `${fieldName} is required`;
        }
        return null;
    },
    
    email(value) {
        if (!value) return null;
        
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!regex.test(value)) {
            return 'Invalid email format';
        }
        return null;
    },
    
    phone(value) {
        if (!value) return null;
        
        const regex = /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/;
        if (!regex.test(value.replace(/\s/g, ''))) {
            return 'Invalid phone number format';
        }
        return null;
    },
    
    url(value) {
        if (!value) return null;
        
        try {
            new URL(value);
            return null;
        } catch {
            return 'Invalid URL format';
        }
    },
    
    minLength(value, min, fieldName = 'Field') {
        if (value && value.length < min) {
            return `${fieldName} must be at least ${min} characters`;
        }
        return null;
    },
    
    maxLength(value, max, fieldName = 'Field') {
        if (value && value.length > max) {
            return `${fieldName} must not exceed ${max} characters`;
        }
        return null;
    },
    
    number(value, fieldName = 'Field') {
        if (value && isNaN(value)) {
            return `${fieldName} must be a number`;
        }
        return null;
    },
    
    positive(value, fieldName = 'Field') {
        if (value && parseFloat(value) <= 0) {
            return `${fieldName} must be a positive number`;
        }
        return null;
    },
    
    date(value, fieldName = 'Field') {
        if (value && isNaN(new Date(value).getTime())) {
            return `${fieldName} must be a valid date`;
        }
        return null;
    },
    
    dateRange(startDate, endDate) {
        if (startDate && endDate) {
            const start = new Date(startDate);
            const end = new Date(endDate);
            
            if (start > end) {
                return 'End date must be after start date';
            }
        }
        return null;
    },
    
    futureDate(value, fieldName = 'Field') {
        if (value) {
            const date = new Date(value);
            const now = new Date();
            
            if (date > now) {
                return `${fieldName} cannot be in the future`;
            }
        }
        return null;
    },
    
    pastDate(value, fieldName = 'Field') {
        if (value) {
            const date = new Date(value);
            const now = new Date();
            
            if (date < now) {
                return `${fieldName} cannot be in the past`;
            }
        }
        return null;
    },
    
    match(value, matchValue, fieldName = 'Field') {
        if (value !== matchValue) {
            return `${fieldName} does not match`;
        }
        return null;
    },
    
    validateForm(formData, rules) {
        const errors = {};
        
        for (const [field, fieldRules] of Object.entries(rules)) {
            const value = formData[field];
            
            for (const rule of fieldRules) {
                const error = rule(value);
                if (error) {
                    errors[field] = error;
                    break;
                }
            }
        }
        
        return {
            isValid: Object.keys(errors).length === 0,
            errors
        };
    }
};