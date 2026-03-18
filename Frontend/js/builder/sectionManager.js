export const SectionManager = {
    sections: {
        personal: { required: true, weight: 10 },
        education: { required: false, weight: 15 },
        experience: { required: false, weight: 20 },
        skills: { required: false, weight: 15 },
        projects: { required: false, weight: 15 },
        certifications: { required: false, weight: 10 },
        publications: { required: false, weight: 5 },
        languages: { required: false, weight: 5 },
        social: { required: false, weight: 3 },
        portfolio: { required: false, weight: 2 }
    },

    resumeData: null,

    init(data) {
        this.resumeData = data;
    },

    validateSection(sectionName, data) {
        const section = this.sections[sectionName];
        if (!section) return { valid: true, errors: [] };

        const errors = [];

        switch (sectionName) {
            case 'personal':
                if (!data.firstName) errors.push('First name is required');
                if (!data.lastName) errors.push('Last name is required');
                if (!data.email) errors.push('Email is required');
                break;

            case 'education':
                if (data && data.length > 0) {
                    data.forEach((item, index) => {
                        if (!item.institution) errors.push(`Education #${index + 1}: Institution is required`);
                        if (!item.degree) errors.push(`Education #${index + 1}: Degree is required`);
                    });
                }
                break;

            case 'experience':
                if (data && data.length > 0) {
                    data.forEach((item, index) => {
                        if (!item.company) errors.push(`Experience #${index + 1}: Company is required`);
                        if (!item.position) errors.push(`Experience #${index + 1}: Position is required`);
                    });
                }
                break;
        }

        return {
            valid: errors.length === 0,
            errors
        };
    },

    calculateCompletion() {
        let totalWeight = 0;
        let completedWeight = 0;

        for (const [section, config] of Object.entries(this.sections)) {
            totalWeight += config.weight;

            if (this.isSectionComplete(section)) {
                completedWeight += config.weight;
            }
        }

        return Math.round((completedWeight / totalWeight) * 100);
    },

    isSectionComplete(sectionName) {
        const data = this.resumeData[sectionName];

        if (!data) return false;

        switch (sectionName) {
            case 'personal':
                return !!(data.firstName && data.lastName && data.email);

            case 'education':
            case 'experience':
            case 'projects':
            case 'certifications':
            case 'publications':
                return data.length > 0;

            case 'skills':
                return data.length > 0 && data.some(cat => cat.items && cat.items.length > 0);

            case 'languages':
                return data.length > 0;

            case 'social':
                return data.length > 0;

            case 'portfolio':
                return data.length > 0;

            default:
                return false;
        }
    },

    getNextIncompleteSection() {
        for (const [section, config] of Object.entries(this.sections)) {
            if (config.required && !this.isSectionComplete(section)) {
                return section;
            }
        }

        for (const [section, config] of Object.entries(this.sections)) {
            if (!config.required && !this.isSectionComplete(section)) {
                return section;
            }
        }

        return null;
    },

    getSectionStats() {
        const stats = {};

        for (const [section, config] of Object.entries(this.sections)) {
            stats[section] = {
                complete: this.isSectionComplete(section),
                required: config.required,
                weight: config.weight
            };
        }

        return stats;
    }
};