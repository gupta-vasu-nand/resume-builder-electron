import { ApiClient } from '../core/apiClient.js';

class PreviewRenderer {
    constructor() {
        this.zoomLevel = 100;
        this.initialize();
    }

    async initialize() {
        const urlParams = new URLSearchParams(window.location.search);
        const template = urlParams.get('template');
        const category = urlParams.get('category') || 'resume';
        const resumeId = urlParams.get('id');

        if (resumeId) {
            await this.loadResumePreview(resumeId, template);
        } else if (template) {
            await this.loadTemplatePreview(template, category);
        }

        this.setupControls();
    }

    async loadResumePreview(resumeId, template) {
        try {
            const response = await ApiClient.get(`/api/export/preview/${resumeId}?template=${template || 'modern'}`);

            const frame = document.getElementById('resume-frame');
            frame.srcdoc = response;

        } catch (error) {
            console.error('Failed to load preview:', error);
            this.showError('Failed to load resume preview');
        }
    }

    async loadTemplatePreview(template, category) {
        try {
            // Load sample data for template preview
            const sampleData = this.getSampleData();

            const response = await ApiClient.post(`/api/templates/${template}/render?category=${category}`, {
                data: sampleData
            });

            const frame = document.getElementById('resume-frame');
            frame.srcdoc = response.data.html;

        } catch (error) {
            console.error('Failed to load template preview:', error);
            this.showError('Failed to load template preview');
        }
    }

    setupControls() {
        // Zoom controls
        document.getElementById('zoom-in').addEventListener('click', () => {
            this.zoomLevel = Math.min(this.zoomLevel + 10, 200);
            this.updateZoom();
        });

        document.getElementById('zoom-out').addEventListener('click', () => {
            this.zoomLevel = Math.max(this.zoomLevel - 10, 50);
            this.updateZoom();
        });

        // Print
        document.getElementById('print-preview').addEventListener('click', () => {
            this.printPreview();
        });

        // Download PDF
        document.getElementById('download-preview').addEventListener('click', () => {
            this.downloadPDF();
        });
    }

    updateZoom() {
        const wrapper = document.getElementById('preview-wrapper');
        wrapper.style.transform = `scale(${this.zoomLevel / 100})`;
        document.getElementById('zoom-level').textContent = `${this.zoomLevel}%`;
    }

    printPreview() {
        const frame = document.getElementById('resume-frame');
        frame.contentWindow.print();
    }

    async downloadPDF() {
        const urlParams = new URLSearchParams(window.location.search);
        const resumeId = urlParams.get('id');

        if (!resumeId) {
            alert('No resume selected for download');
            return;
        }

        try {
            await ApiClient.download(`/api/export/pdf/${resumeId}`, 'resume.pdf');
        } catch (error) {
            console.error('Download failed:', error);
            alert('Failed to download PDF');
        }
    }

    getSampleData() {
        return {
            personalInfo: {
                firstName: 'John',
                lastName: 'Doe',
                fullName: 'John Doe',
                email: 'john.doe@example.com',
                phone: '+1 (555) 123-4567',
                title: 'Senior Software Engineer',
                summary: 'Experienced software engineer with 8+ years of expertise in full-stack development, cloud architecture, and team leadership.',
                city: 'San Francisco',
                country: 'USA'
            },
            education: [
                {
                    institution: 'Stanford University',
                    degree: 'Master of Science in Computer Science',
                    startDate: '2012-09-01',
                    endDate: '2014-06-01',
                    description: 'Focus on Artificial Intelligence and Machine Learning',
                    dateRange: 'Sep 2012 - Jun 2014'
                },
                {
                    institution: 'University of California, Berkeley',
                    degree: 'Bachelor of Science in Computer Science',
                    startDate: '2008-09-01',
                    endDate: '2012-06-01',
                    description: 'Graduated with Honors',
                    dateRange: 'Sep 2008 - Jun 2012'
                }
            ],
            experience: [
                {
                    company: 'Tech Corp',
                    position: 'Senior Software Engineer',
                    startDate: '2018-03-01',
                    current: true,
                    description: 'Lead developer for cloud-based applications',
                    achievements: [
                        'Led team of 5 developers to successfully deliver major platform upgrade',
                        'Improved system performance by 40% through optimization',
                        'Implemented CI/CD pipeline reducing deployment time by 60%'
                    ],
                    technologies: ['React', 'Node.js', 'AWS', 'MongoDB'],
                    dateRange: 'Mar 2018 - Present'
                },
                {
                    company: 'Startup Inc',
                    position: 'Software Engineer',
                    startDate: '2014-07-01',
                    endDate: '2018-02-01',
                    description: 'Full-stack developer for web applications',
                    achievements: [
                        'Developed and maintained multiple client projects',
                        'Mentored junior developers and conducted code reviews'
                    ],
                    technologies: ['Angular', 'Python', 'Django', 'PostgreSQL'],
                    dateRange: 'Jul 2014 - Feb 2018'
                }
            ],
            skills: [
                {
                    category: 'Frontend',
                    items: ['React', 'Vue.js', 'Angular', 'TypeScript', 'HTML5', 'CSS3']
                },
                {
                    category: 'Backend',
                    items: ['Node.js', 'Python', 'Java', 'Go', 'REST APIs', 'GraphQL']
                },
                {
                    category: 'Database',
                    items: ['MongoDB', 'PostgreSQL', 'MySQL', 'Redis']
                },
                {
                    category: 'DevOps',
                    items: ['AWS', 'Docker', 'Kubernetes', 'Jenkins', 'GitHub Actions']
                }
            ],
            projects: [
                {
                    name: 'E-commerce Platform',
                    role: 'Lead Developer',
                    description: 'Built a scalable e-commerce platform serving 100k+ users',
                    technologies: ['React', 'Node.js', 'MongoDB', 'AWS'],
                    link: 'https://example.com',
                    dateRange: 'Jan 2022 - Present'
                },
                {
                    name: 'Mobile Payment App',
                    role: 'Backend Developer',
                    description: 'Developed secure payment processing system',
                    technologies: ['Python', 'Django', 'PostgreSQL', 'Redis'],
                    dateRange: 'Jun 2021 - Dec 2021'
                }
            ],
            languages: [
                { name: 'English', proficiency: 'Native' },
                { name: 'Spanish', proficiency: 'Professional' },
                { name: 'French', proficiency: 'Conversational' }
            ],
            certifications: [
                {
                    name: 'AWS Certified Solutions Architect',
                    organization: 'Amazon Web Services',
                    issueDate: '2023-01-15'
                },
                {
                    name: 'Certified Kubernetes Administrator',
                    organization: 'CNCF',
                    issueDate: '2022-08-20'
                }
            ],
            hasEducation: true,
            hasExperience: true,
            hasSkills: true,
            hasProjects: true,
            hasLanguages: true,
            hasCertifications: true
        };
    }

    showError(message) {
        const frame = document.getElementById('resume-frame');
        frame.srcdoc = `
            <html>
                <head>
                    <style>
                        body {
                            font-family: Arial, sans-serif;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            height: 100vh;
                            margin: 0;
                            background: #f5f5f5;
                        }
                        .error {
                            text-align: center;
                            padding: 2rem;
                            background: white;
                            border-radius: 8px;
                            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                        }
                        .error h2 {
                            color: #ef4444;
                            margin-bottom: 1rem;
                        }
                        .error p {
                            color: #666;
                        }
                    </style>
                </head>
                <body>
                    <div class="error">
                        <h2>Error Loading Preview</h2>
                        <p>${message}</p>
                    </div>
                </body>
            </html>
        `;
    }
}

// Initialize preview
document.addEventListener('DOMContentLoaded', () => {
    new PreviewRenderer();
});