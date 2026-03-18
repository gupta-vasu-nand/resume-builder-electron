const mongoose = require('mongoose');

const educationSchema = new mongoose.Schema({
    institution: { type: String, required: true },
    degree: { type: String, required: true },
    fieldOfStudy: String,
    startDate: Date,
    endDate: Date,
    current: { type: Boolean, default: false },
    grade: String,
    description: String,
    activities: [String],
    location: String
});

const experienceSchema = new mongoose.Schema({
    company: { type: String, required: true },
    position: { type: String, required: true },
    location: String,
    startDate: Date,
    endDate: Date,
    current: { type: Boolean, default: false },
    description: String,
    achievements: [String],
    technologies: [String]
});

const projectSchema = new mongoose.Schema({
    name: { type: String, required: true },
    description: String,
    role: String,
    startDate: Date,
    endDate: Date,
    current: { type: Boolean, default: false },
    technologies: [String],
    highlights: [String],
    link: String,
    github: String,
    images: [String]
});

const certificationSchema = new mongoose.Schema({
    name: { type: String, required: true },
    organization: { type: String, required: true },
    issueDate: Date,
    expirationDate: Date,
    neverExpires: { type: Boolean, default: false },
    credentialId: String,
    credentialUrl: String,
    image: String
});

const publicationSchema = new mongoose.Schema({
    title: { type: String, required: true },
    publisher: { type: String, required: true },
    date: Date,
    url: String,
    description: String,
    authors: [String],
    doi: String
});

const languageSchema = new mongoose.Schema({
    name: { type: String, required: true },
    proficiency: {
        type: String,
        enum: ['Basic', 'Conversational', 'Professional', 'Native', 'Fluent'],
        default: 'Professional'
    }
});

const socialSchema = new mongoose.Schema({
    platform: { type: String, required: true },
    url: { type: String, required: true },
    username: String
});

const portfolioItemSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: String,
    category: String,
    image: String,
    link: String,
    date: Date,
    tags: [String]
});

const resumeSchema = new mongoose.Schema({
    resumeName: { type: String, required: true, default: 'Untitled Resume' },
    documentType: {
        type: String,
        enum: ['resume', 'cv', 'portfolio'],
        default: 'resume'
    },

    // Personal Information
    personalInfo: {
        firstName: String,
        lastName: String,
        email: String,
        phone: String,
        address: String,
        city: String,
        state: String,
        zipCode: String,
        country: String,
        title: String,
        summary: String,
        profileImage: String,
        dateOfBirth: Date,
        nationality: String
    },

    // Sections
    education: [educationSchema],
    experience: [experienceSchema],
    skills: [{
        category: String,
        items: [String]
    }],
    projects: [projectSchema],
    certifications: [certificationSchema],
    publications: [publicationSchema],
    languages: [languageSchema],
    social: [socialSchema],
    portfolioGallery: [portfolioItemSchema],

    // Template settings
    template: {
        name: { type: String, default: 'modern' },
        primaryColor: { type: String, default: '#2563eb' },
        fontFamily: { type: String, default: 'Inter' },
        fontSize: { type: Number, default: 14 },
        spacing: { type: String, default: 'normal' }
    },

    // Metadata
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

// Update timestamp on save - FIXED: removed 'next' parameter and return Promise
resumeSchema.pre('save', function () {
    this.updatedAt = new Date();
    return Promise.resolve();
});

// Index for searching
resumeSchema.index({
    'personalInfo.firstName': 'text',
    'personalInfo.lastName': 'text',
    resumeName: 'text'
});

module.exports = mongoose.model('Resume', resumeSchema);