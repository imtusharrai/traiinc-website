document.addEventListener("DOMContentLoaded", async () => {
    // Bot Detection for SEO
    if (/bot|googlebot|crawler|spider|robot|crawling/i.test(navigator.userAgent)) {
        document.documentElement.classList.add('bot-detected');
    }

    // --- Tech Page Renderer ---
    function renderTechPage(data, pageId) {
        return `
            <!-- HERO -->
            <header class="hero hero-half">
                <div class="container hero-content center">
                    <h1 class="hero-title">${data.name} Development</h1>
                    <p class="hero-subtitle">${data.description}</p>
                    <div class="hero-cta justify-center">
                        <a href="contact.html" class="btn-primary large">Get in Touch</a>
                    </div>
                </div>
            </header>
            <!-- WHY TRAI -->
            <section class="container fade-in section-pad">
                <div class="section-header">
                    <h4 class="mini-title">Why Trai Inc for ${data.name}?</h4>
                    <h2>Engineering that drives results.</h2>
                </div>
                <div class="tech-why-text">
                    <p>${data.why_us}</p>
                </div>
            </section>
            <!-- USE CASES -->
            <section class="container fade-in section-pad-bottom">
                <div class="section-header center">
                    <h4 class="mini-title">Common Applications</h4>
                    <h2>Where we apply ${data.name}</h2>
                </div>
                <div class="bento-grid">
                    ${data.use_cases.map((useCase, idx) => `
                        <div class="bento-card ${idx % 3 === 0 ? 'wide' : ''} fade-in">
                            <div class="bento-icon brand-gradient-bg"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg></div>
                            <h3 class="bento-title">${useCase}</h3>
                        </div>
                    `).join('')}
                </div>
            </section>
            <!-- BOTTOM CTA -->
            <section class="container fade-in section-pad text-center">
                <div class="hero-card">
                    <h2>Ready to build with ${data.name}?</h2>
                    <p class="tech-cta-desc">Talk directly to senior engineers — no sales reps, no fluff.</p>
                    <a href="contact.html" class="btn-primary large mx-auto">Start Your Project</a>
                </div>
            </section>
        `;
    }

    // --- Mobile Service Page Renderer ---
    function renderMobileServicePage(data, pageId) {
        return `
            <!-- HERO -->
            <header class="hero hero-half">
                <div class="container hero-content center">
                    <h1 class="hero-title">${data.name}</h1>
                    <p class="hero-subtitle">${data.description}</p>
                    <div class="hero-cta justify-center">
                        <a href="contact.html" class="btn-primary large">Get in Touch</a>
                    </div>
                </div>
            </header>
            <!-- WHY TRAI -->
            <section class="container fade-in section-pad">
                <div class="section-header">
                    <h4 class="mini-title">Why Trai Inc for ${data.name}?</h4>
                    <h2>Engineering that drives results.</h2>
                </div>
                <div class="tech-why-text">
                    <p>${data.why_us}</p>
                </div>
            </section>
            <!-- USE CASES -->
            <section class="container fade-in section-pad-bottom">
                <div class="section-header center">
                    <h4 class="mini-title">Common Applications</h4>
                    <h2>Where we apply ${data.name}</h2>
                </div>
                <div class="bento-grid">
                    ${data.use_cases.map((useCase, idx) => `
                        <div class="bento-card ${idx % 3 === 0 ? 'wide' : ''} fade-in">
                            <div class="bento-icon brand-gradient-bg"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="6" y="2" width="12" height="20" rx="2"/><line x1="11" y1="18" x2="13" y2="18"/></svg></div>
                            <h3 class="bento-title">${useCase}</h3>
                        </div>
                    `).join('')}
                </div>
            </section>
            <!-- BOTTOM CTA -->
            <section class="container fade-in section-pad text-center">
                <div class="hero-card">
                    <h2>Ready to build your ${data.name}?</h2>
                    <p class="tech-cta-desc">Talk directly to senior engineers — no sales reps, no fluff.</p>
                    <a href="contact.html" class="btn-primary large mx-auto">Start Your Project</a>
                </div>
            </section>
        `;
    }
    // --- Case Study Page Renderer ---
    function renderCaseStudy(data, pageId) {
        const sections = [
            { key: 'introduction', icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></svg>', title: 'Overview' },
            { key: 'challenge', icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>', title: 'The Challenge' },
            { key: 'solution', icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>', title: 'The Solution' },
            { key: 'results', icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="3 17 9 11 13 15 21 6"/><polyline points="15 6 21 6 21 12"/></svg>', title: 'The Results' }
        ];

        return `
            <header class="cf-hero-wrapper case-study-hero-split">
                <div class="container case-study-hero-grid fade-in">
                    <div class="case-study-hero-text">
                        <h4 class="mini-title" data-cms-bind="tag">${data.hero.tag}</h4>
                        <h1 class="solutions-header-title" data-cms-bind="title">${data.hero.title}</h1>
                    </div>
                    ${data.hero.image ? `
                    <div class="case-study-hero-image">
                        <img src="${data.hero.image}" alt="${data.hero.title}" />
                    </div>
                    ` : ''}
                </div>
            </header>

            <section class="container fade-in" style="padding:60px 0;">
                <div style="max-width:800px;margin:0 auto;">
                    ${sections.map(s => data.tabs[s.key] ? `
                    <div class="spec-card fade-in" style="margin-bottom:24px;padding:32px;">
                        <h3 style="display:flex;align-items:center;gap:10px;margin-bottom:16px;font-weight:600;color:var(--text-main);">
                            <span style="">${s.icon}</span> ${s.title}
                        </h3>
                        <p style="line-height:1.65;color:var(--text-muted);">${data.tabs[s.key].text}</p>
                    </div>
                    ` : '').join('')}

                    ${data.learnMore && data.learnMore.length ? `
                    <div style="margin-top:40px;">
                        <h3 style="font-weight:600;color:var(--text-main);margin-bottom:16px;">More Case Studies</h3>
                        <div style="display:flex;gap:12px;flex-wrap:wrap;">
                            ${data.learnMore.map(item => `
                                <a href="${item.link}" class="btn-primary" style="padding:10px 20px;">${item.name} →</a>
                            `).join('')}
                        </div>
                    </div>
                    ` : ''}
                </div>
            </section>

            <section class="content-section center section-pad-lg border-t-light">
                <div class="container">
                    <h2 class="mb-8">Have a similar project?</h2>
                    <a href="contact.html" class="btn btn-primary">Get in Touch →</a>
                </div>
            </section>
        `;
    }

    // --- Development Process Page Renderer ---
    function renderProcess(data) {
        return `
            <header class="hero hero-half">
                <div class="container hero-content center">
                    <h4 class="mini-title">${data.header.subtitle || 'OUR PROCESS'}</h4>
                    <h1 class="hero-title">${data.header.title}</h1>
                    ${data.intro ? `<p class="hero-subtitle">${data.intro.text}</p>` : ''}
                </div>
            </header>

            ${data.model && data.model.advantages && data.model.advantages.length ? `
            <section class="container fade-in section-pad">
                <div class="section-header center">
                    <h4 class="mini-title">${data.model.subtitle || ''}</h4>
                    <h2>${data.model.title || ''}</h2>
                    ${data.model.description ? `<p class="section-desc">${data.model.description}</p>` : ''}
                </div>
                <div class="bento-grid">
                    ${data.model.advantages.map((adv, idx) => `
                        <div class="bento-card ${idx % 3 === 0 ? 'wide' : ''} fade-in">
                            <div class="bento-icon brand-gradient-bg">${adv.icon || '⚡'}</div>
                            <h3 class="bento-title">${adv.title}</h3>
                            <p class="bento-desc">${adv.desc}</p>
                        </div>
                    `).join('')}
                </div>
            </section>
            ` : ''}

            <section class="container fade-in section-pad text-center">
                <div class="hero-card">
                    <h2>${data.cta.title}</h2>
                    <p class="tech-cta-desc">${data.cta.description}</p>
                    <a href="contact.html" class="btn-primary large mx-auto">${data.cta.button_text || 'Get in Touch'}</a>
                </div>
            </section>
        `;
    }

    // Fetch and Render Dynamic Content
    const pageId = document.body.getAttribute("data-page") || "";
    const dynamicContainer = document.getElementById("content") || document.getElementById("dynamic-content");

    const servicePages = [
        'ai-agents', 'ai-automation', 'ai-voice-agents', 'cloud-devops',
        'custom-software', 'content-creation', 'cybersecurity', 'data-analytics', 'digital-marketing',
        'enterprise-platforms', 'lead-gen-scraping', 'mobile-apps', 'motion-video',
        'remote-monitoring', 'solar-remote-monitoring', 'ui-ux-design', 'web-development', 'workflow-automation',
        'flutter-app-development', 'ecommerce-development', 'custom-crm-development', 'wordpress-cms-development',
        'ai-automation-development'
    ];

    // Only pages with a registered renderer should fetch JSON
    const renderers = {
        'bhu-master': renderCaseStudy,
        workezy: renderCaseStudy,
        'dashak-pharma': renderCaseStudy,
        'om-group': renderCaseStudy,
        home: renderHome,
        about: renderAbout,
        'why-trai': renderAbout,
        'our-purpose': renderAbout,
        'hire-dedicated-developers': renderAbout,
        team: renderAbout,
        'client-reviews': renderAbout,
        'our-development-process': renderProcess,
        'engagement-models': renderAbout,
        'project-communication-strategy': renderAbout,
        solutions: renderSolutions,
        industries: renderIndustries,
        products: renderProducts,
        incubation: renderIncubation,
        careers: renderCareers,
        partner: renderPartner,
        contact: renderContact,
        incubator: renderIncubatorPage,
        'ai-engineering': renderAiEngineeringPage,
        lucknow: renderCityPage,
        bengaluru: renderCityPage,
        'cape-town': renderCityPage,
        lusaka: renderCityPage,
        clients: renderClients,
        startups: renderAudiencePage,
        smb: renderAudiencePage,
        enterprise: renderAudiencePage,
        d2c: renderD2C,
        msmes: renderD2C,
        'app-store': renderAppStore,
        'choosing-a-development-partner': renderTrustPage,
        blog: renderBlog,
        'blog-ai-agents-replacing-manual-workflows': renderBlogPost,
        'blog-aws-vs-azure-vs-gcp': renderBlogPost,
        'blog-local-seo-rank-google-maps': renderBlogPost,
        'blog-5-free-digital-tools-msme': renderBlogPost,
        'blog-whatsapp-business-security': renderBlogPost,
        'blog-building-mvp-30-days': renderBlogPost,
        'blog-react-native-vs-flutter': renderBlogPost,
        privacy: renderLegal,
        terms: renderLegal,
        refund: renderLegal
    };

    servicePages.forEach(slug => {
        renderers[slug] = renderServicePage;
    });

    const industryPages = [
        'healthcare-software-development-lucknow',
        'real-estate-crm-solutions-lucknow',
        'retail-pos-ecommerce-apps-lucknow',
        'pharma-distribution-software-lucknow',
        'fintech-banking-software-lucknow',
        'logistics-supply-chain-software-lucknow',
        'education-school-erp-software-lucknow',
        'manufacturing-erp-software-lucknow',
        'restaurant-pos-billing-software-lucknow',
        'travel-hospitality-software-lucknow'
    ];

    industryPages.forEach(slug => {
        renderers[slug] = renderIndustryLandingPage;
    });

    
// ══════════════════════════════════════════════════════════════════════════════
// INCUBATOR & 30-DAY MVP LAUNCHPAD RENDERER
// ══════════════════════════════════════════════════════════════════════════════
function renderIncubatorPage(data) {
    const hero = data.hero || {};
    const stages = data.journey_stages || [];
    const models = data.engagement_models || [];
    const faq = data.faq || {};

    return `
    <section class="cf-hero-wrapper incubator-hero">
        <div class="contact-hero-mesh" aria-hidden="true"></div>
        <div class="cf-hero-content fade-in text-center">
            <div class="biz-badge mb-4">${hero.badge || 'TRAI INC · ZERO-TO-ONE INCUBATOR & MVP LAUNCHPAD'}</div>
            <h1 class="hero-cosmos-title" data-cms-bind="title">${hero.title || 'Build an Investor-Ready Startup in 30 Days.'}</h1>
            <p class="hero-cosmos-subtitle max-w-3xl mx-auto" data-cms-bind="subtitle">${hero.subtitle || ''}</p>
            <div class="hero-cosmos-cta-group justify-center">
                <a href="${hero.cta_primary?.href || '#apply'}" class="btn-primary large">${hero.cta_primary?.text || 'Apply for 2026 Cohort'}</a>
                <a href="${hero.cta_secondary?.href || 'ai-engineering.html'}" class="btn-secondary large">${hero.cta_secondary?.text || 'Explore AI Engineering'}</a>
            </div>
            ${hero.stats ? `
            <div class="incubator-stats-grid">
                ${hero.stats.map(s => `
                <div class="incubator-stat-card">
                    <strong class="incubator-stat-val">${s.value}</strong>
                    <span class="incubator-stat-lbl">${s.label}</span>
                </div>
                `).join('')}
            </div>` : ''}
        </div>
    </section>

    <section class="content-section incubator-stages-section" id="journey">
        <div class="container">
            <div class="section-header center mb-12">
                <span class="mini-title">PRODUCTIZED VENTURE ENGINE</span>
                <h2>The 4-Stage Sprint: From Thesis to Capital-Ready</h2>
                <p class="section-subtitle max-w-2xl mx-auto">A proven institutional process turning concepts into live software with real user traction and investor data room readiness.</p>
            </div>
            <div class="incubator-stages-grid">
                ${stages.map((st, idx) => `
                <div class="incubator-stage-card fade-in">
                    <div class="stage-card-header">
                        <div class="stage-meta">
                            <span class="stage-num">${st.stage}</span>
                            <span class="stage-timeline">${st.timeline}</span>
                        </div>
                        <h3 class="stage-title">${st.title}</h3>
                        <span class="stage-sub">${st.subtitle}</span>
                    </div>
                    <p class="stage-desc">${st.desc}</p>
                    <div class="stage-deliverables">
                        <span class="deliverables-title">Key Sprint Deliverables:</span>
                        <ul>
                            ${(st.deliverables || []).map(d => `
                            <li><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> <span>${d}</span></li>
                            `).join('')}
                        </ul>
                    </div>
                </div>
                `).join('')}
            </div>
        </div>
    </section>

    <section class="content-section home-section-shaded" id="models">
        <div class="container">
            <div class="section-header center mb-12">
                <span class="mini-title">FLEXIBLE PARTNERSHIP STRUCTURES</span>
                <h2>Choose Your Incubation Track</h2>
                <p class="section-subtitle max-w-2xl mx-auto">Retain 100% equity in a milestone sprint or apply for our selective technical co-founding track.</p>
            </div>
            <div class="incubator-models-grid">
                ${models.map(m => `
                <div class="incubator-model-card fade-in">
                    <div class="model-badge">${m.badge}</div>
                    <h3 class="model-title">${m.title}</h3>
                    <p class="model-desc">${m.desc}</p>
                    <div class="model-terms">${m.terms}</div>
                    <ul class="model-features">
                        ${(m.features || []).map(f => `
                        <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> <span>${f}</span></li>
                        `).join('')}
                    </ul>
                    <a href="${m.href}" class="btn-primary w-full text-center mt-6">${m.cta}</a>
                </div>
                `).join('')}
            </div>
        </div>
    </section>

    <section class="content-section" id="apply">
        <div class="container">
            <div class="incubator-apply-wrapper fade-in">
                <div class="section-header center mb-8">
                    <span class="mini-title">2026 COHORT APPLICATION</span>
                    <h2>Apply for Startup Incubation &amp; 30-Day MVP Launchpad</h2>
                    <p class="section-subtitle max-w-2xl mx-auto">Tell us about your venture thesis. Our technical partners review every submission within 48 hours.</p>
                </div>
                <form id="incubatorForm" action="/api/contact" method="POST" class="contact-form max-w-3xl mx-auto">
                    <input type="hidden" name="project_track" value="startup-incubator-mvp">
                    <input type="text" name="website_url" style="display:none" tabindex="-1" autocomplete="off">
                    
                    <div class="contact-form-row">
                        <div class="contact-field">
                            <label class="contact-field-label">Founder Name <span class="contact-required">*</span></label>
                            <input type="text" name="name" required placeholder="Your full name" class="contact-field-input">
                        </div>
                        <div class="contact-field">
                            <label class="contact-field-label">Email Address <span class="contact-required">*</span></label>
                            <input type="email" name="email" required placeholder="founder@company.com" class="contact-field-input">
                        </div>
                    </div>
                    <div class="contact-form-row">
                        <div class="contact-field">
                            <label class="contact-field-label">WhatsApp / Phone <span class="contact-required">*</span></label>
                            <input type="tel" name="phone" required placeholder="+91 98765 43210" class="contact-field-input">
                        </div>
                        <div class="contact-field">
                            <label class="contact-field-label">Startup / Project Name <span class="contact-required">*</span></label>
                            <input type="text" name="company" required placeholder="E.g. Nexus AI" class="contact-field-input">
                        </div>
                    </div>
                    <div class="contact-form-row">
                        <div class="contact-field">
                            <label class="contact-field-label">Current Venture Stage <span class="contact-required">*</span></label>
                            <select name="venture_stage" required class="contact-field-input contact-field-select">
                                <option value="" disabled selected>Select Current Stage</option>
                                <option value="concept">Napkin Thesis / Ideation</option>
                                <option value="wireframes">Figma Wireframes Ready</option>
                                <option value="prototype">Early Prototype / Beta Users</option>
                                <option value="scaling">Existing MVP Looking for Institutional Rewrite</option>
                            </select>
                        </div>
                        <div class="contact-field">
                            <label class="contact-field-label">Meeting Format (Online Only)</label>
                            <select name="meeting_mode" class="contact-field-input contact-field-select">
                                <option value="google-meet" selected>Online Video Call (Google Meet)</option>
                                <option value="zoom">Online Video Call (Zoom Video)</option>
                                <option value="whatsapp-video">Online Video Call (WhatsApp Video)</option>
                            </select>
                        </div>
                    </div>
                    <div class="contact-field">
                        <label class="contact-field-label">Venture Thesis &amp; Problem Solved <span class="contact-required">*</span></label>
                        <textarea name="message" required rows="4" placeholder="Briefly describe what problem your startup solves, target market, and expected monetization model..." class="contact-field-input contact-field-textarea"></textarea>
                    </div>
                    <button type="submit" class="btn-primary large w-full mt-4">Submit Incubation Application →</button>
                    <p class="text-xs text-muted text-center mt-3">Under our strict Non-Disclosure Agreement (NDA). 100% intellectual property confidentiality guaranteed.</p>
                </form>
            </div>
        </div>
    </section>

    ${renderFaq(faq)}
    `;
}

// ══════════════════════════════════════════════════════════════════════════════
// AI ENGINEERING & SCOPE ESTIMATOR RENDERER
// ══════════════════════════════════════════════════════════════════════════════
function renderAiEngineeringPage(data) {
    const hero = data.hero || {};
    const architectures = data.architectures || [];
    const faq = data.faq || {};

    return `
    <section class="cf-hero-wrapper ai-eng-hero">
        <div class="contact-hero-mesh" aria-hidden="true"></div>
        <div class="cf-hero-content fade-in text-center">
            <div class="biz-badge mb-4">${hero.badge || 'TIER-1 AI & SOFTWARE ENGINEERING PODS'}</div>
            <h1 class="hero-cosmos-title" data-cms-bind="title">${hero.title || 'Senior AI Architects & Full-Stack Pods. 40% Lower Burn.'}</h1>
            <p class="hero-cosmos-subtitle max-w-3xl mx-auto" data-cms-bind="subtitle">${hero.subtitle || ''}</p>
            <div class="hero-cosmos-cta-group justify-center">
                <a href="${hero.cta_primary?.href || '#estimator'}" class="btn-primary large">${hero.cta_primary?.text || 'Interactive Scope Estimator ↓'}</a>
                <a href="${hero.cta_secondary?.href || 'contact.html?type=strategy-call'}" class="btn-secondary large">${hero.cta_secondary?.text || 'Book Strategy Call'}</a>
            </div>
            ${hero.metrics ? `
            <div class="incubator-stats-grid">
                ${hero.metrics.map(m => `
                <div class="incubator-stat-card">
                    <strong class="incubator-stat-val">${m.value}</strong>
                    <span class="incubator-stat-lbl">${m.label}</span>
                </div>
                `).join('')}
            </div>` : ''}
        </div>
    </section>

    <section class="content-section" id="estimator">
        <div class="container">
            <div class="section-header center mb-8">
                <span class="mini-title">LIVE ARCHITECTURE &amp; SCOPE TOOL</span>
                <h2>Startup &amp; Software Scope + Funding-Readiness Estimator</h2>
                <p class="section-subtitle max-w-2xl mx-auto">Select your venture parameters to instantly generate technical architecture specifications, sprint milestones, funding diligence checklists, and estimated budget ranges.</p>
            </div>
            
            <div class="estimator-tool-container fade-in">
                <div class="estimator-controls">
                    <div class="estimator-group">
                        <label class="estimator-label">1. Select Project Track</label>
                        <div class="estimator-options" id="estTrackOptions">
                            <button type="button" class="est-option-btn active" data-track="mvp">30-Day Startup MVP</button>
                            <button type="button" class="est-option-btn" data-track="ai-agent">Autonomous AI Agent Pod</button>
                            <button type="button" class="est-option-btn" data-track="saas">Multi-Tenant SaaS Platform</button>
                            <button type="button" class="est-option-btn" data-track="mobile">Cross-Platform Mobile App</button>
                        </div>
                    </div>

                    <div class="estimator-group">
                        <label class="estimator-label">2. Core Modules &amp; Capabilities</label>
                        <div class="estimator-chips-grid" id="estModules">
                            <label class="est-chip"><input type="checkbox" checked value="auth"> <span>User Auth &amp; RBAC</span></label>
                            <label class="est-chip"><input type="checkbox" checked value="payments"> <span>Payments &amp; Subscriptions</span></label>
                            <label class="est-chip"><input type="checkbox" checked value="admin"> <span>Admin CRM &amp; Telemetry</span></label>
                            <label class="est-chip"><input type="checkbox" value="rag"> <span>Enterprise RAG Search</span></label>
                            <label class="est-chip"><input type="checkbox" value="agents"> <span>Multi-Agent Swarm</span></label>
                            <label class="est-chip"><input type="checkbox" value="whatsapp"> <span>WhatsApp AI Bot</span></label>
                            <label class="est-chip"><input type="checkbox" value="edge"> <span>Sub-100ms Edge APIs</span></label>
                            <label class="est-chip"><input type="checkbox" checked value="dataroom"> <span>DPIIT &amp; Investor Data Room</span></label>
                        </div>
                    </div>

                    <div class="estimator-group">
                        <label class="estimator-label">3. Target Sprint Cadence</label>
                        <div class="estimator-options" id="estTimeline">
                            <button type="button" class="est-timeline-btn active" data-timeline="rapid">Rapid Sprint (4 Weeks)</button>
                            <button type="button" class="est-timeline-btn" data-timeline="standard">Standard Sprint (8 Weeks)</button>
                            <button type="button" class="est-timeline-btn" data-timeline="deep">Enterprise Rollout (12 Weeks)</button>
                        </div>
                    </div>
                </div>

                <div class="estimator-output-card" id="estimatorResult">
                    <div class="output-header">
                        <span class="output-badge" id="resBadge">Ready for Production Sprints</span>
                        <h3 class="output-title" id="resTitle">30-Day Investor-Ready MVP Architecture</h3>
                    </div>
                    
                    <div class="output-block">
                        <span class="output-subheading">Recommended Modern Tech Stack:</span>
                        <div class="output-tags" id="resStack">
                            <span class="output-tag">Next.js 15 (React 19)</span>
                            <span class="output-tag">Node.js / FastAPI</span>
                            <span class="output-tag">PostgreSQL / Cloudflare D1</span>
                            <span class="output-tag">Razorpay / Stripe</span>
                            <span class="output-tag">Docker / GitHub Actions</span>
                        </div>
                    </div>

                    <div class="output-block">
                        <span class="output-subheading">Sprint Milestones &amp; Cadence:</span>
                        <p class="output-timeline-text" id="resMilestones"><strong>Week 1:</strong> Architecture &amp; wireframes · <strong>Weeks 2–3:</strong> Core auth, CRUD &amp; payments · <strong>Week 4:</strong> Admin, QA &amp; Investor Data Room.</p>
                    </div>

                    <div class="output-block">
                        <span class="output-subheading">Investor Due Diligence Readiness:</span>
                        <ul class="output-checklist" id="resChecklist">
                            <li>✓ 100% Full IP &amp; Source Code Ownership Handover</li>
                            <li>✓ DPIIT Recognition &amp; SISFS Grant Eligibility Audit</li>
                            <li>✓ Institutional Pitch Deck &amp; 3-Year Audited Financial Model</li>
                        </ul>
                    </div>

                    <div class="output-footer">
                        <div class="output-burn-stat">
                            <span class="burn-lbl">Engineering Pod Allocation:</span>
                            <strong class="burn-val" id="resPod">Lead Architect + 2 Full-Stack Seniors</strong>
                        </div>
                        <a href="contact.html?type=strategy-call&track=ai-engineering" class="btn-primary output-cta-btn" id="resCta">Lock In This Sprint Architecture →</a>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <section class="content-section home-section-shaded" id="architectures">
        <div class="container">
            <div class="section-header center mb-12">
                <span class="mini-title">PRODUCTION ARCHITECTURES</span>
                <h2>Real Production Blueprints Built by Senior Pods</h2>
                <p class="section-subtitle max-w-2xl mx-auto">We do not hide behind marketing buzzwords. Here is how our senior software architects engineer real AI workflows and edge systems.</p>
            </div>

            <div class="arch-blueprints-grid">
                ${architectures.map(a => `
                <div class="arch-card fade-in">
                    <div class="arch-card-top">
                        <span class="arch-tag">${a.title}</span>
                        <h3 class="arch-heading">${a.subtitle}</h3>
                        <p class="arch-desc">${a.desc}</p>
                    </div>
                    <div class="arch-pipeline">
                        <span class="pipeline-label">Execution Pipeline:</span>
                        <div class="pipeline-steps">
                            ${(a.diagram_steps || []).map((step, sIdx) => `
                            <div class="pipeline-step">
                                <span class="step-num">${sIdx + 1}</span>
                                <div>
                                    <strong>${step.label}</strong>
                                    <p>${step.desc}</p>
                                </div>
                            </div>
                            `).join('')}
                        </div>
                    </div>
                    <div class="arch-stack">
                        <span class="stack-label">Stack:</span>
                        <div class="stack-tags">
                            ${(a.tech_stack || []).map(t => `<span class="stack-pill">${t}</span>`).join('')}
                        </div>
                    </div>
                </div>
                `).join('')}
            </div>
        </div>
    </section>

    ${renderFaq(faq)}

    <section class="ptr-cta-section">
        <div class="container">
            <div class="ptr-cta-card fade-in text-center">
                <div class="ptr-cta-glow"></div>
                <h2 class="ptr-cta-title">Ready to Ship with Senior Architects?</h2>
                <p class="ptr-cta-desc max-w-2xl mx-auto">Skip the junior agency fluff. Partner with dedicated senior pods at 40% lower burn rate with guaranteed sprint milestones.</p>
                <div class="ptr-cta-buttons justify-center mt-6">
                    <a href="contact.html?type=strategy-call" class="btn-primary large">Schedule Technical Scoping</a>
                    <a href="https://wa.me/917905495478?text=Hi%20TRAI%20Inc,%20I'd%20like%20to%20discuss%20an%20AI%20or%20software%20project." target="_blank" rel="noopener noreferrer" class="whatsapp-btn">Direct WhatsApp Sync</a>
                </div>
            </div>
        </div>
    </section>
    `;
}

// ══════════════════════════════════════════════════════════════════════════════
// REGIONAL CITY PAGES RENDERER (Lucknow, Bengaluru, Cape Town, Lusaka)
// ══════════════════════════════════════════════════════════════════════════════
function renderCityPage(data) {
    const cases = data.cases || [];
    const highlights = data.highlights || [];
    const faq = data.faq || [];

    return `
    <section class="cf-hero-wrapper city-hero">
        <div class="contact-hero-mesh" aria-hidden="true"></div>
        <div class="cf-hero-content fade-in text-center">
            <div class="biz-badge mb-4">${data.kicker || 'REGIONAL MEETING & DELIVERY HUB'}</div>
            <h1 class="hero-cosmos-title" data-cms-bind="title">${data.h1}</h1>
            <p class="hero-cosmos-subtitle max-w-3xl mx-auto" data-cms-bind="subtitle">${data.subtitle}</p>
            <div class="hero-cosmos-cta-group justify-center">
                <a href="#book-hub" class="btn-primary large">Schedule Online Strategy Call</a>
                <a href="https://wa.me/917905495478" target="_blank" rel="noopener noreferrer" class="btn-secondary large">Chat on WhatsApp</a>
            </div>
        </div>
    </section>

    <section class="content-section" id="hub-details">
        <div class="container">
            <div class="city-hub-grid">
                <div class="city-hub-card fade-in">
                    <span class="hub-kicker">OPERATIONAL ROLE</span>
                    <h3 class="hub-role-title">${data.role}</h3>
                    <div class="hub-address-block">
                        <strong>Office Location:</strong>
                        <p class="hub-address-text">${data.address}</p>
                        ${data.landmark ? `<p class="hub-landmark"><em>Landmark:</em> ${data.landmark}</p>` : ''}
                    </div>
                    <div class="hub-contact-quick">
                        <a href="tel:${data.phone}" class="contact-link">📞 ${data.phone}</a>
                        <a href="mailto:${data.email}" class="contact-link">✉️ ${data.email}</a>
                    </div>
                </div>

                <div class="city-capabilities-card fade-in">
                    <span class="hub-kicker">HUB CAPABILITIES</span>
                    <h3 class="hub-role-title">Why Ambitious Leaders Choose This Hub</h3>
                    <ul class="city-highlights-list">
                        ${highlights.map(h => `
                        <li><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> <span>${h}</span></li>
                        `).join('')}
                    </ul>
                </div>
            </div>
        </div>
    </section>

    <section class="content-section home-section-shaded" id="regional-proof">
        <div class="container">
            <div class="section-header center mb-10">
                <span class="mini-title">PROVEN IMPACT</span>
                <h2>Quantified Deployments Managed from ${data.city}</h2>
            </div>
            <div class="city-cases-grid">
                ${cases.map(c => `
                <div class="city-case-card fade-in">
                    <span class="city-case-sector">${c.sector}</span>
                    <h3 class="city-case-title">${c.name}</h3>
                    <p class="city-case-outcome">${c.outcome}</p>
                    <a href="clients.html" class="city-case-link">Read Case Study →</a>
                </div>
                `).join('')}
            </div>
        </div>
    </section>

    <section class="content-section" id="book-hub">
        <div class="container">
            <div class="incubator-apply-wrapper fade-in max-w-3xl mx-auto">
                <div class="section-header center mb-8">
                    <span class="mini-title">ONLINE TECHNICAL SCOPING</span>
                    <h2>Book an Online Discovery Session with Senior Architects</h2>
                    <p class="section-subtitle">Schedule a dedicated virtual strategy call (Google Meet / Zoom) with our senior engineering and startup architects for your ${data.city} venture.</p>
                </div>
                <form id="cityMeetingForm" action="/api/contact" method="POST" class="contact-form">
                    <input type="hidden" name="meeting_mode" value="online-video">
                    <input type="text" name="website_url" style="display:none" tabindex="-1" autocomplete="off">
                    
                    <div class="contact-form-row">
                        <div class="contact-field">
                            <label class="contact-field-label">Full Name <span class="contact-required">*</span></label>
                            <input type="text" name="name" required placeholder="Your name" class="contact-field-input">
                        </div>
                        <div class="contact-field">
                            <label class="contact-field-label">Email Address <span class="contact-required">*</span></label>
                            <input type="email" name="email" required placeholder="you@company.com" class="contact-field-input">
                        </div>
                    </div>
                    <div class="contact-form-row">
                        <div class="contact-field">
                            <label class="contact-field-label">Phone / WhatsApp <span class="contact-required">*</span></label>
                            <input type="tel" name="phone" required placeholder="+91 98765 43210" class="contact-field-input">
                        </div>
                        <div class="contact-field">
                            <label class="contact-field-label">Project Type <span class="contact-required">*</span></label>
                            <select name="project_track" required class="contact-field-input contact-field-select">
                                <option value="" disabled selected>Select Project Scope</option>
                                <option value="startup-incubator-mvp">Startup Incubation &amp; 30-Day MVP</option>
                                <option value="ai-agents-automation">AI Agents &amp; Workflow Automation</option>
                                <option value="custom-software-saas">Custom Software &amp; SaaS Platform</option>
                                <option value="mobile-apps">Mobile Application Engineering</option>
                                <option value="enterprise-erp-cloud">Enterprise ERP / Cloud Migration</option>
                            </select>
                        </div>
                    </div>
                    <div class="contact-field">
                        <label class="contact-field-label">Meeting Agenda &amp; Requirements <span class="contact-required">*</span></label>
                        <textarea name="message" required rows="3" placeholder="Tell us what you would like to discuss during your online strategy call..." class="contact-field-input contact-field-textarea"></textarea>
                    </div>
                    <button type="submit" class="btn-primary large w-full mt-4">Confirm Online Strategy Call →</button>
                </form>
            </div>
        </div>
    </section>

    <section class="faq-section fade-in">
        <div class="container">
            <div class="section-header center mb-10">
                <span class="mini-title">LOCAL FREQUENTLY ASKED QUESTIONS</span>
                <h2>Frequently Asked Questions — ${data.city}</h2>
            </div>
            <div class="faq-accordion max-w-3xl mx-auto">
                ${faq.map(item => `
                <div class="faq-item">
                    <button class="faq-question">
                        <span>${item.q}</span>
                        <svg class="faq-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
                    </button>
                    <div class="faq-answer">
                        <p>${item.a}</p>
                    </div>
                </div>
                `).join('')}
            </div>
        </div>
    </section>
    `;
}


window.__TRAI_RENDERERS__ = renderers;

    let renderFn = renderers[pageId];
    if (pageId.startsWith('tech-')) {
        renderFn = renderTechPage;
    } else if (pageId.startsWith('blog-') && pageId !== 'blog') {
        renderFn = renderBlogPost;
    }

    if (renderFn && dynamicContainer) {
        try {
            // Only fetch and re-render if the static HTML wasn't generated (i.e. if the loader is still there or it says Loading...)
            if (dynamicContainer.querySelector('.loader') || dynamicContainer.innerHTML.includes('Loading...')) {
                let fetchUrl = '';
                const caseStudyPages = ['bhu-master', 'workezy', 'dashak-pharma', 'om-group'];
                
                if (pageId.startsWith('tech-')) {
                    fetchUrl = 'data/technologies.json';
                } else if (caseStudyPages.includes(pageId)) {
                    fetchUrl = 'data/case-studies.json';
                } else {
                    fetchUrl = servicePages.includes(pageId) ? `data/services.json` : `data/${pageId}.json`;
                }

                const response = await fetch(`${fetchUrl}?v=` + new Date().getTime());
                if (!response.ok) throw new Error("Network response was not ok");
                let data = await response.json();
                
                if (caseStudyPages.includes(pageId)) {
                    data = data[pageId];
                }
                
                if (pageId.startsWith('tech-')) {
                    const techId = pageId.replace('tech-', '');
                    let foundTech = null;
                    for (const cat of data.categories) {
                        const tech = cat.technologies.find(t => t.id === techId);
                        if (tech) { foundTech = tech; break; }
                    }
                    if (foundTech) {
                        data = foundTech;
                    } else {
                        throw new Error("Technology not found in technologies.json");
                    }
                } else if (pageId.startsWith('mobile-') && pageId !== 'mobile-apps') {
                    const mobileId = pageId.replace('mobile-', '');
                    let foundService = data.services.find(s => s.id === mobileId);
                    if (foundService) {
                        data = foundService;
                    } else {
                        throw new Error("Mobile service not found in mobile-services.json");
                    }
                }

                dynamicContainer.innerHTML = renderFn(data, pageId);
            }

            initAnimations();

            // --- Blog filter click handler ---
            if (pageId === 'blog') {
                document.querySelectorAll('.blog-filter').forEach(btn => {
                    btn.addEventListener('click', function() {
                        document.querySelectorAll('.blog-filter').forEach(b => b.classList.remove('active'));
                        this.classList.add('active');
                        const filter = this.getAttribute('data-filter');
                        const cards = document.querySelectorAll('.blog-card');
                        const featured = document.querySelector('.blog-featured');
                        if (filter === 'All Posts') {
                            cards.forEach(c => { c.style.display = ''; });
                            if (featured) featured.style.display = '';
                        } else {
                            cards.forEach(c => {
                                c.style.display = c.getAttribute('data-tag') === filter ? '' : 'none';
                            });
                            if (featured) {
                                featured.style.display = featured.getAttribute('data-tag') === filter ? '' : 'none';
                            }
                        }
                    });
                });
            }

            // --- Products & Devices filter click handler ---
            if (pageId === 'products') {
                const filterBtns = document.querySelectorAll('.products-filter-btn');
                const cards = document.querySelectorAll('.product-card');
                const countEl = document.getElementById('productsResultCount');
                filterBtns.forEach(btn => {
                    btn.addEventListener('click', () => {
                        filterBtns.forEach(b => {
                            b.classList.remove('active');
                            b.setAttribute('aria-pressed', 'false');
                        });
                        btn.classList.add('active');
                        btn.setAttribute('aria-pressed', 'true');
                        const filter = btn.getAttribute('data-filter') || 'All Products & Devices';
                        let visible = 0;
                        cards.forEach(card => {
                            const match = filter === 'All Products & Devices' || card.getAttribute('data-category') === filter;
                            card.hidden = !match;
                            if (match) visible++;
                        });
                        if (countEl) {
                            countEl.textContent = `Showing ${visible} ${visible === 1 ? 'device' : 'devices'}`;
                        }
                    });
                });
            }

            // Initialize 3D TRAI Bot and Audience Gallery on home page
            function initInteractiveFeatures() {
                const currentPage = document.body.getAttribute('data-page') || pageId;
                if (currentPage === 'home') {
                    if (window.TraiBot && typeof window.TraiBot.init === 'function') {
                        window.TraiBot.init('#traibot-container');
                    } else {
                        setTimeout(() => {
                            if (window.TraiBot && typeof window.TraiBot.init === 'function') {
                                window.TraiBot.init('#traibot-container');
                            }
                        }, 100);
                    }

                    // Audience Gallery Auto-Rotate
                    document.querySelectorAll('.audience-gallery-card').forEach(gallery => {
                        const slides = gallery.querySelectorAll('.audience-gallery-slide');
                        const pills = gallery.querySelectorAll('.audience-gallery-pill');
                        if (slides.length <= 1) return;
                        let currentIdx = 0;
                        let timer = null;

                        function switchSlide(idx) {
                            currentIdx = idx;
                            slides.forEach((s, i) => s.classList.toggle('active', i === currentIdx));
                            pills.forEach((p, i) => p.classList.toggle('active', i === currentIdx));
                        }

                        function startTimer() {
                            if (timer) clearInterval(timer);
                            timer = setInterval(() => {
                                switchSlide((currentIdx + 1) % slides.length);
                            }, 3800);
                        }

                        gallery.addEventListener('mouseenter', () => { if (timer) clearInterval(timer); });
                        gallery.addEventListener('mouseleave', startTimer);
                        startTimer();
                    });
                }
            }

            window.__TRAI_REINIT_INTERACTIVE__ = initInteractiveFeatures;
            window.__TRAI_REINIT_ANIMATIONS__ = initAnimations;
            initInteractiveFeatures();


            function showFormModal(type, title, message) {
                const existing = document.getElementById('formModal');
                if (existing) existing.remove();
                const icon = type === 'success'
                    ? '<svg width="56" height="56" viewBox="0 0 56 56" fill="none"><circle cx="28" cy="28" r="28" fill="#10B981" opacity="0.12"/><circle cx="28" cy="28" r="20" fill="#10B981" opacity="0.2"/><path d="M20 28.5L25.5 34L36 22" stroke="#10B981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
                    : '<svg width="56" height="56" viewBox="0 0 56 56" fill="none"><circle cx="28" cy="28" r="28" fill="#EF4444" opacity="0.12"/><circle cx="28" cy="28" r="20" fill="#EF4444" opacity="0.2"/><path d="M22 22L34 34M34 22L22 34" stroke="#EF4444" stroke-width="3" stroke-linecap="round"/></svg>';
                const overlay = document.createElement('div');
                overlay.id = 'formModal';
                overlay.innerHTML = `
                    <div class="form-modal-overlay">
                        <div class="form-modal-card">
                            <div class="form-modal-icon">${icon}</div>
                            <h3 class="form-modal-title">${title}</h3>
                            <p class="form-modal-msg">${message}</p>
                            <button class="btn-primary form-modal-btn" onclick="document.getElementById('formModal').remove()">OK</button>
                        </div>
                    </div>`;
                document.body.appendChild(overlay);
                overlay.querySelector('.form-modal-overlay').addEventListener('click', function(e) {
                    if (e.target === this) overlay.remove();
                });
            }

            // --- Explicitly render Turnstile widget for SPA-injected content ---
            function renderTurnstileWidget() {
                const container = document.querySelector('.cf-turnstile');
                if (!container) return;
                // Clear any stale children from failed auto-render attempts
                container.innerHTML = '';
                turnstile.render(container, {
                    sitekey: container.getAttribute('data-sitekey'),
                    action: container.getAttribute('data-action') || '',
                    theme: container.getAttribute('data-theme') || 'auto'
                });
            }
            const turnstileContainer = document.querySelector('.cf-turnstile');
            if (turnstileContainer) {
                if (typeof turnstile !== 'undefined') {
                    renderTurnstileWidget();
                } else {
                    // Turnstile api.js hasn't loaded yet (async/defer), wait for it
                    let attempts = 0;
                    const waitForTurnstile = setInterval(() => {
                        attempts++;
                        if (typeof turnstile !== 'undefined') {
                            clearInterval(waitForTurnstile);
                            renderTurnstileWidget();
                        } else if (attempts > 50) { // Give up after ~5 seconds
                            clearInterval(waitForTurnstile);
                            console.warn('Turnstile API failed to load');
                        }
                    }, 100);
                }
            }

            // --- FormSubmit Contact Form Handler ---
            const contactFormEl = document.getElementById('contactForm');
            if (contactFormEl) {
                contactFormEl.addEventListener('submit', async function(e) {
                    e.preventDefault();
                    const btn = document.getElementById('contactSubmitBtn');
                    const result = document.getElementById('formResult');
                    const formData = new FormData(contactFormEl);

                    // Use the official Turnstile JS API to get the token
                    let turnstileToken = '';
                    if (typeof turnstile !== 'undefined') {
                        turnstileToken = turnstile.getResponse() || '';
                    }
                    if (!turnstileToken) {
                        // Fallback: try FormData extraction
                        const tokens = formData.getAll('cf-turnstile-response');
                        turnstileToken = (tokens.find(t => t && t.trim() !== '')) || '';
                    }
                    if (!turnstileToken) {
                        showFormModal('error', 'Verification Required', 'Please complete the security check before submitting.');
                        return;
                    }

                    // Ensure the token is in the FormData for the backend
                    formData.set('cf-turnstile-response', turnstileToken);

                    btn.disabled = true;
                    btn.textContent = 'Sending...';

                    try {
                        const response = await fetch(contactFormEl.action, {
                            method: 'POST',
                            body: formData
                        });
                        if (response.ok) {
                            contactFormEl.reset();
                            document.querySelectorAll('.contact-service-chip input:checked').forEach(cb => {
                                cb.checked = false;
                                cb.closest('.contact-service-chip').classList.remove('selected');
                            });
                            showFormModal('success', 'Message Sent!', 'We\'ll get back to you within 24 hours. Check your inbox for a confirmation email.');
                        } else {
                            const data = await response.json().catch(() => ({}));
                            const errorMsg = data.error || 'Please try again or reach out via WhatsApp.';
                            const details = data.details ? ` (${data.details.join(', ')})` : '';
                            showFormModal('error', 'Something went wrong', errorMsg + details);
                        }
                    } catch (err) {
                        showFormModal('error', 'Network Error', 'Please check your connection and try again.');
                    }
                    btn.disabled = false;
                    btn.textContent = 'Send Inquiry';
                });
            }

        } catch (error) {
            dynamicContainer.innerHTML = `<div class="container section-pad text-center">
                    <h2>Error loading content. Please run this via a local server (e.g. VSCode Live Server).</h2>
                    <p class="text-muted mt-3">${error.message}</p>
                </div>`;
            console.error("Error fetching data:", error);
        }
    } else {
        // Static page — just init animations
        initAnimations();
    }
});

/* ===== PAGE RENDERERS ===== */

function renderFaq(faq) {
    if (!faq || !faq.items || !faq.items.length) return '';
    return `
    <!-- ════════ FAQ ════════ -->
    <section class="faq-section fade-in">
        <div class="container faq-container">
            <div class="section-header center">
                <h4 class="mini-title">${faq.subtitle}</h4>
                <h2>${faq.title}</h2>
            </div>
            <div class="faq-accordion">
                ${faq.items.map((item, i) => `
                <div class="faq-item">
                    <button type="button" class="faq-question" aria-expanded="false" aria-controls="faq-answer-${i}">
                        <span>${item.q}</span>
                        <span class="faq-chevron" aria-hidden="true">${chevronDownSvg}</span>
                    </button>
                    <div id="faq-answer-${i}" class="faq-answer" role="region">
                        <p class="faq-answer-text">${item.a}</p>
                    </div>
                </div>`).join('')}
            </div>
        </div>
    </section>
    `;
}

const chevronDownSvg = `<svg viewBox="0 0 10 6" width="10" height="6"><path d="M1 1l4 4 4-4" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>`;

const audienceIcons = {
    device: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2"/><line x1="11" y1="18" x2="13" y2="18"/></svg>`,
    chat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
    chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="20" x2="20" y2="20"/><rect x="6" y="12" width="3" height="8"/><rect x="11" y="7" width="3" height="13"/><rect x="16" y="15" width="3" height="5"/></svg>`,
    pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
    globe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z"/></svg>`,
    spark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></svg>`,
    cloud: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M17 18a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.6 1.7A4 4 0 0 0 6.5 18h10.5z"/></svg>`,
    briefcase: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
    "chart-up": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 17 9 11 13 15 21 6"/><polyline points="15 6 21 6 21 12"/></svg>`,
    building: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18"/><line x1="8" y1="8" x2="8" y2="8.01"/><line x1="12" y1="8" x2="12" y2="8.01"/><line x1="16" y1="8" x2="16" y2="8.01"/><line x1="8" y1="12" x2="8" y2="12.01"/><line x1="12" y1="12" x2="12" y2="12.01"/><line x1="16" y1="12" x2="16" y2="12.01"/><line x1="9" y1="21" x2="9" y2="16"/><line x1="15" y1="21" x2="15" y2="16"/></svg>`,
    database: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>`,
    users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    mail: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 7l-10 6L2 7"/></svg>`,
    clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    whatsapp: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>`,
    map: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>`,
    lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
    mic: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`,
    bolt: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    code: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
    palette: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r="1.5" fill="currentColor" stroke="none"/><circle cx="17.5" cy="10.5" r="1.5" fill="currentColor" stroke="none"/><circle cx="8.5" cy="7.5" r="1.5" fill="currentColor" stroke="none"/><circle cx="6.5" cy="12.5" r="1.5" fill="currentColor" stroke="none"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.7-.8 1.7-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.8-1.7 1.7-1.7H17c2.8 0 5-2.2 5-5 0-5.5-4.5-9.5-10-9.5z"/></svg>`,
    shield: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    cart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>`,
    truck: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13" rx="2"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>`
};

const vectorIconMap = {
    // Industries & Verticals
    "⚖️": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>`,
    "⚖": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>`,
    "🏥": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`,
    "🛍️": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>`,
    "🛍": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>`,
    "🚛": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13" rx="2"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>`,
    "🎓": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`,
    "🏠": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
    "📺": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>`,
    "✈️": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>`,
    "✈": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>`,
    "🏭": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`,
    "🍽️": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></svg>`,
    "🍽": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></svg>`,
    "🚗": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="7" rx="2"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/><path d="M5 11l2-5h10l2 5"/></svg>`,
    "💻": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
    "🛠️": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
    "🛠": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
    "🏦": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M3 10h18M5 10v11M9 10v11M15 10v11M19 10v11M12 3l9 7H3l9-7z"/></svg>`,
    // Tech & Core Engineering
    "🤖": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4M8 16h.01M16 16h.01"/></svg>`,
    "🧠": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 4.44-2.04zM14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-4.44-2.04z"/></svg>`,
    "⚙️": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    "⚙": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    "🗣️": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    "🗣": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    "📄": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
    "☁️": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>`,
    "☁": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>`,
    "⚡": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    "🛡️": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    "🛡": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    "🔒": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
    "📈": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`,
    "📉": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>`,
    "📊": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
    "🎯": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`,
    "🚀": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/></svg>`,
    "🎨": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r="1.5" fill="currentColor"/><circle cx="17.5" cy="10.5" r="1.5" fill="currentColor"/><circle cx="8.5" cy="7.5" r="1.5" fill="currentColor"/><circle cx="6.5" cy="12.5" r="1.5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.7-.8 1.7-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.8-1.7 1.7-1.7H17c2.8 0 5-2.2 5-5 0-5.5-4.5-9.5-10-9.5z"/></svg>`,
    "🖋️": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/><circle cx="11" cy="11" r="2"/></svg>`,
    "🖋": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/><circle cx="11" cy="11" r="2"/></svg>`,
    "🖱️": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="7"/><line x1="12" y1="6" x2="12" y2="10"/></svg>`,
    "🖱": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="7"/><line x1="12" y1="6" x2="12" y2="10"/></svg>`,
    "📐": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 22h20M2 22L16 8l4 4-14 14z"/><line x1="14" y1="10" x2="16" y2="12"/><line x1="11" y1="13" x2="13" y2="15"/><line x1="8" y1="16" x2="10" y2="18"/></svg>`,
    "✨": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/></svg>`,
    "⏱️": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="14" r="8"/><path d="M12 2v2"/><path d="M12 10v4l2.5 2.5"/></svg>`,
    "⏱": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="14" r="8"/><path d="M12 2v2"/><path d="M12 10v4l2.5 2.5"/></svg>`,
    "🏢": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="9" y1="6" x2="9" y2="6.01"/><line x1="15" y1="6" x2="15" y2="6.01"/><line x1="9" y1="10" x2="9" y2="10.01"/><line x1="15" y1="10" x2="15" y2="10.01"/><line x1="9" y1="14" x2="9" y2="14.01"/><line x1="15" y1="14" x2="15" y2="14.01"/><line x1="9" y1="18" x2="15" y2="18"/></svg>`,
    "📱": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>`,
    "🌐": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
    "🤝": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m11 17 2 2a1 1 0 0 0 1.4 0l4.6-4.6a1 1 0 0 0 0-1.4l-2-2"/><path d="m18 10 1-1a2 2 0 0 0 0-3l-2-2a2 2 0 0 0-3 0l-1 1"/><path d="m6 14 1 1a2 2 0 0 0 3 0l2-2a2 2 0 0 0 0-3l-1-1"/><path d="m2 18 4.6-4.6a1 1 0 0 1 1.4 0l2 2a1 1 0 0 1 0 1.4L5.4 21.4a1 1 0 0 1-1.4 0L2 19.4a1 1 0 0 1 0-1.4z"/></svg>`,
    "🧪": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2v7.31M14 2v7.31M8.5 2h7M14 9.3a6.5 6.5 0 1 1-4 0"/></svg>`,
    "🔭": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3L6 7l11 11 4-4L10 3z"/><path d="M14 7l3 3M7 17l-4 4M21 21l-4-4"/></svg>`,
    "💰": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8M12 6v2M12 16v2"/></svg>`,
    "🔗": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
    "🔌": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 12h-5M6 12H1M9 16l-3-4 3-4M15 8l3 4-3 4"/></svg>`,
    "💳": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>`,
    "🔐": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/><circle cx="12" cy="16" r="1"/></svg>`,
    "📜": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><path d="M8 6h8M8 10h8M8 14h5"/></svg>`,
    "🏗️": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 22h20M6 22V6l8-4v20M6 12h8M6 16h8M14 6l6 4v12"/></svg>`,
    "🏗": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 22h20M6 22V6l8-4v20M6 12h8M6 16h8M14 6l6 4v12"/></svg>`,
    "🛒": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>`,
    "📦": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>`,
    "🚚": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13" rx="2"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>`,
    "💬": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
    "🏪": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
    "🔄": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>`,
    "📋": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>`,
    "💼": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>`,
    "🖥️": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
    "🖥": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
    "🔧": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
    "🚫": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>`,
    "🕷️": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 4v4M12 16v4M4 12h4M16 12h4M6 6l2.8 2.8M15.2 15.2L18 18M6 18l2.8-2.8M15.2 8.8L18 6"/></svg>`,
    "🎬": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/></svg>`,
    "📝": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>`,
    "📘": `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`
};

function renderVectorIcon(val, defaultSvg = '') {
    if (!val) return defaultSvg;
    if (typeof val === 'string' && val.includes('<svg')) return val;
    if (audienceIcons && audienceIcons[val]) return audienceIcons[val];
    const trimmed = String(val).trim();
    if (vectorIconMap[trimmed]) return vectorIconMap[trimmed];
    const stripped = trimmed.replace(/\uFE0F/g, '');
    if (vectorIconMap[stripped]) return vectorIconMap[stripped];
    return defaultSvg || val;
}

document.addEventListener('click', (e) => {
    const btn = e.target.closest('.faq-question, .pricing-faq-question');
    if (!btn) return;
    const item = btn.closest('.faq-item, .pricing-faq-item');
    const isOpen = item.classList.contains('open');
    item.classList.toggle('open', !isOpen);
    btn.setAttribute('aria-expanded', String(!isOpen));
});

document.addEventListener('click', (e) => {
    const tab = e.target.closest('.service-tech-tab');
    if (!tab) return;
    const wrapper = tab.closest('.service-tech-card');
    const index = tab.dataset.tabIndex;
    wrapper.querySelectorAll('.service-tech-tab').forEach(t => t.classList.toggle('active', t.dataset.tabIndex === index));
    wrapper.querySelectorAll('.service-tech-panel').forEach(p => p.classList.toggle('active', p.dataset.panelIndex === index));
});

document.addEventListener('click', (e) => {
    const pill = e.target.closest('.audience-gallery-pill');
    if (pill) {
        const gallery = pill.closest('.audience-gallery-card');
        if (!gallery) return;
        const targetIndex = parseInt(pill.dataset.slideTo, 10);
        gallery.querySelectorAll('.audience-gallery-slide').forEach((s, idx) => {
            s.classList.toggle('active', idx === targetIndex);
        });
        gallery.querySelectorAll('.audience-gallery-pill').forEach((p, idx) => {
            p.classList.toggle('active', idx === targetIndex);
        });
        return;
    }

    const tab = e.target.closest('.audience-tab-btn');
    if (!tab) return;
    const wrapper = tab.closest('.audience-finder');
    const id = tab.dataset.audienceTab;
    wrapper.querySelectorAll('.audience-tab-btn').forEach(t => {
        const active = t.dataset.audienceTab === id;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
    });
    wrapper.querySelectorAll('.audience-panel').forEach(p => p.classList.toggle('active', p.dataset.audiencePanel === id));
});

const clientBrandNames = {
    'bhima-gold.png': 'Bhima Gold',
    'dynapar-qps.png': 'Dynapar QPS',
    'anuschka.png': 'Anuschka',
    'klipsch.png': 'Klipsch Audio',
    'Bajaj-150x150.png': 'Bajaj',
    'hmt.png': 'HMT',
    'clever-cubes.png': 'Clever Cubes',
    'shallwe.png': 'Shall We Dance',
    'newish.png': 'Newish',
    'park-inn-150x150.png': 'Park Inn by Radisson'
};

function renderTrustAvatars(avatars) {
    if (!Array.isArray(avatars) || avatars.length === 0) return '';
    return avatars.map((a, i) => {
        if (typeof a === 'object' && a !== null) {
            const isBadge = a.isBadge;
            const cls = isBadge ? 'trust-avatar trust-avatar-5 trust-avatar-badge' : `trust-avatar trust-avatar-${(i % 4) + 1}`;
            return `<span class="${cls}" title="${a.name || a.initials}" aria-label="${a.name || a.initials}">${a.initials}</span>`;
        }
        return `<span class="trust-avatar trust-avatar-${(i % 5) + 1}" title="Verified Enterprise Client">${a}</span>`;
    }).join('');
}

document.addEventListener('click', (e) => {
    const opt = e.target.closest('.estimator-opt');
    if (!opt) return;
    const group = opt.closest('.estimator-options');
    if (!group) return;
    group.querySelectorAll('.estimator-opt').forEach(b => b.classList.remove('active'));
    opt.classList.add('active');

    const activeScope = document.querySelector('[data-estimator-group="scope"] .estimator-opt.active');
    const activeScale = document.querySelector('[data-estimator-group="scale"] .estimator-opt.active');
    if (!activeScope || !activeScale) return;

    const baseWeeks = activeScope.dataset.weeks || '3-5';
    const baseCost = activeScope.dataset.cost || '₹1.5L – ₹3L';
    const team = activeScope.dataset.team || '1 Lead Architect + 1 Senior';
    const scale = activeScale.dataset.scale || 'standard';

    let displayWeeks = baseWeeks + ' Sprints';
    let displayCost = baseCost;
    if (scale === 'high') {
        displayCost = baseCost.replace('₹1.5L', '₹2.2L').replace('₹2.5L', '₹3.5L').replace('₹3.5L', '₹4.8L');
    } else if (scale === 'enterprise') {
        displayCost = 'Custom Enterprise (₹5L+)';
        displayWeeks = '6–12 Sprints';
    }

    const weeksEl = document.getElementById('estimator-weeks');
    const costEl = document.getElementById('estimator-cost');
    const teamEl = document.getElementById('estimator-team');
    const ctaEl = document.getElementById('estimator-cta');
    if (weeksEl) weeksEl.textContent = displayWeeks;
    if (costEl) costEl.textContent = displayCost;
    if (teamEl) teamEl.textContent = team;
    if (ctaEl) ctaEl.setAttribute('href', 'contact.html?scope=' + encodeURIComponent(activeScope.dataset.scope || 'mvp') + '&scale=' + encodeURIComponent(scale));
});

document.addEventListener('click', (e) => {
    const opt = e.target.closest('.wizard-opt');
    if (!opt) return;
    const group = opt.closest('.wizard-options');
    if (!group) return;
    group.querySelectorAll('.wizard-opt').forEach(b => b.classList.remove('active'));
    opt.classList.add('active');

    const activeStage = document.querySelector('[data-wizard-group="stage"] .wizard-opt.active');
    const activeModel = document.querySelector('[data-wizard-group="model"] .wizard-opt.active');
    const activeTech = document.querySelector('[data-wizard-group="tech"] .wizard-opt.active');
    if (!activeStage || !activeModel || !activeTech) return;

    const weeks = activeStage.dataset.weeks || '4 Weeks';
    const pod = activeStage.dataset.pod || '1 Lead Architect + 1 Senior';
    const tier = activeStage.dataset.tier || '0-to-1 MVP Launchpad';
    const modelText = activeModel.dataset.modelLabel || 'Milestone Sprints (100% IP Ownership, 0% Equity)';
    const model = activeModel.dataset.model || 'cash';
    const stage = activeStage.dataset.stage || 'idea';
    const tech = activeTech.dataset.tech || 'mobile';

    const weeksEl = document.getElementById('wizard-weeks');
    const podEl = document.getElementById('wizard-pod');
    const titleEl = document.getElementById('wizard-program-title');
    const descEl = document.getElementById('wizard-program-desc');
    const modelEl = document.getElementById('wizard-model-text');
    const badgeEl = document.getElementById('wizard-badge');
    const ctaEl = document.getElementById('wizard-cta');

    if (weeksEl) weeksEl.textContent = weeks;
    if (podEl) podEl.textContent = pod;
    if (titleEl) titleEl.textContent = tier;
    if (modelEl) modelEl.textContent = modelText;
    
    if (descEl) {
        if (model === 'hybrid') {
            descEl.textContent = 'Selective technical co-founding track with subsidized cash sprints and aligned advisory equity.';
            if (badgeEl) badgeEl.textContent = 'Co-Builder Track';
        } else {
            descEl.textContent = 'Venture-ready fullstack deployment in 4 weekly milestone sprints with 100% IP ownership.';
            if (badgeEl) badgeEl.textContent = 'Fast-Track';
        }
    }

    if (ctaEl) {
        ctaEl.setAttribute('href', 'contact.html?track=' + encodeURIComponent(tier) + '&stage=' + encodeURIComponent(stage) + '&model=' + encodeURIComponent(model) + '&tech=' + encodeURIComponent(tech));
    }
});

function renderHome(data) {
    const hero = data.hero || {};
    const un = data.un_agency || {};
    const cap = data.capabilities || {};
    const sb = data.services_banner || {};
    const proof = data.proof || {};
    const conv = data.conversion || {};
    const af = data.audience_finder;

    return `
    <!-- ════════ HERO — AI SOFTWARE STUDIO & STARTUP INCUBATOR ════════ -->
    <section class="hero-cosmos" id="hero-cosmos">
        <div id="traibot-container"></div>

        <!-- Content Layer -->
        <div class="hero-cosmos-content">
            <p class="hero-cosmos-eyebrow">${hero.badge || 'TRAI INC · AI SOFTWARE STUDIO & STARTUP INCUBATOR'}</p>
            <h1 class="hero-cosmos-title" data-cms-bind="title">
                <span class="hero-cosmos-line hero-cosmos-line--1">${hero.heading_line1 || 'Build Production AI &'}</span>
                <span class="hero-cosmos-line hero-cosmos-line--2">${hero.heading_line2 || 'Investor-Ready Startups—'}</span>
                <span class="hero-cosmos-line hero-cosmos-line--3"><em class="hero-cosmos-ai">${hero.heading_highlight || 'At Lean Burn.'}</em></span>
            </h1>
            <p class="hero-cosmos-subtitle" data-cms-bind="subtitle">${hero.subtitle || 'From 30-day startup MVPs and seed-funding readiness to custom AI agents and enterprise software—Trai Inc partners with ambitious founders across Bengaluru, Delhi-NCR, Lucknow, Cape Town, and Lusaka to ship real software fast.'}</p>
            <div class="hero-cosmos-cta-group">
                <a href="${hero.cta_primary?.href || 'incubator.html'}" class="btn-primary large hero-cosmos-cta">${hero.cta_primary?.text || 'Launch Your Startup / MVP'}</a>
                <a href="${hero.cta_secondary?.href || 'ai-engineering.html'}" class="hero-cosmos-cta-secondary">${hero.cta_secondary?.text || 'Scope an AI or Software Project'}</a>
            </div>
            <div class="hero-cosmos-trust">
                <div class="hero-trust-avatars">
                    ${renderTrustAvatars(hero.trust_avatars)}
                </div>
                <span>Trusted by <strong class="trust-count">${hero.trust_line || '138+ Enterprise Deliveries'}</strong>${hero.trust_suffix ? ` ${hero.trust_suffix}` : ''}</span>
            </div>
            <div class="hero-reassurance-strip">
                <span class="hero-reassurance-pill">${audienceIcons.shield} Milestone Delivery Guarantee</span>
                <span class="hero-reassurance-pill">${audienceIcons.bolt} Senior Engineers Only</span>
                <span class="hero-reassurance-pill">${audienceIcons.code} 100% Full IP Ownership</span>
            </div>
        </div>

    </section>

    <!-- ════════ CHOOSE YOUR TRACK — SPLIT CARDS ════════ -->
    <section class="choose-track-section fade-in" id="tracks">
        <div class="container">
            <div class="section-header center mb-8">
                <span class="mini-title">${data.choose_tracks?.subtitle || 'CHOOSE YOUR PATHWAY'}</span>
                <h2>${data.choose_tracks?.title || 'Two Tailored Pathways for Founders & Technical Leaders'}</h2>
            </div>
            <div class="choose-track-grid">
                ${(data.choose_tracks?.tracks || []).map(t => `
                <div class="choose-track-card ${t.id === 'founders' ? 'choose-track-card--founders' : 'choose-track-card--enterprise'}">
                    <div class="track-card-top">
                        <div class="track-meta">
                            <span class="track-badge">${t.track_number}</span>
                            <span class="track-audience">${t.audience}</span>
                        </div>
                        <h3 class="track-title">${t.title}</h3>
                        <p class="track-desc">${t.desc}</p>
                    </div>
                    <div class="track-features-block">
                        <span class="track-features-label">Deliverables &amp; Scope:</span>
                        <ul class="track-features-list">
                            ${(t.features || []).map(f => `
                            <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> <span>${f}</span></li>
                            `).join('')}
                        </ul>
                    </div>
                    <div class="track-card-bottom">
                        <div class="track-engagement">
                            <span class="engagement-label">Engagement Model:</span>
                            <span class="engagement-text">${t.engagement}</span>
                        </div>
                        <a href="${t.cta_href}" class="${t.id === 'founders' ? 'btn-primary' : 'btn-secondary'} track-cta-btn">${t.cta_text}</a>
                    </div>
                </div>
                `).join('')}
            </div>
        </div>
    </section>

    <!-- ════════ CLIENT LOGOS (CURATED ENTERPRISE PARTNERS) ════════ -->
    ${(() => {
        if (!data.clients_logos || data.clients_logos.length === 0) return '';
        const logos = data.clients_logos.slice(0, 10);
        const renderLogoItem = (logo) => {
            const fileName = typeof logo === 'object' && logo !== null ? (logo.file || logo.src) : logo;
            const brandName = typeof logo === 'object' && logo !== null ? (logo.name || logo.title) : (clientBrandNames[fileName] || 'Enterprise Client');
            return `
            <div class="client-logo-item" title="${brandName}">
                <img src="assets/clients/${fileName}" alt="${brandName}" class="client-logo-img" loading="lazy">
            </div>`;
        };
        return `
        <section class="client-marquee-section" aria-label="Brands We Have Worked With">
            <div class="container">
                <div class="section-header text-center client-marquee-header">
                    <span class="mini-title">${data.clients_section?.subtitle || 'PROVEN IMPACT ACROSS INDIA & GLOBAL MARKETS'}</span>
                    <h2 class="text-3xl md:text-5xl font-bold mt-2">${data.clients_section?.title || 'Brands & Enterprises We Have Partnered With'}</h2>
                </div>
            </div>
            <div class="marquee-container">
                <div class="marquee-row">
                    <div class="marquee-track">
                        <div class="marquee-group">
                            ${logos.map(renderLogoItem).join('')}
                        </div>
                        <div class="marquee-group" aria-hidden="true">
                            ${logos.map(renderLogoItem).join('')}
                        </div>
                    </div>
                </div>
            </div>
        </section>
        `;
    })()}

    <!-- ════════ THE PROOF (FLAGSHIP CASE STUDIES & VERIFIED METRICS) ════════ -->
    ${proof && proof.title ? `
    <section class="content-section fade-in home-section-shaded home-section-bordered-top">
        <div class="container">
            <div class="section-header center mb-10">
                <h4 class="mini-title">${proof.subtitle || 'THE PROOF'}</h4>
                <h2>${proof.title || 'Proven engineering for real businesses.'}</h2>
            </div>
            
            <!-- Directory Card -->
            <div class="directory-card fade-in">
                <div class="featured-case-study-card__content">
                    <h3 class="featured-case-study-card__title mb-4">${proof.directoryCard?.title || 'See what we have built.'}</h3>
                    <p class="featured-case-study-card__desc text-lg mb-6 leading-tight">${proof.directoryCard?.description || 'From real estate marketplaces to pharmaceutical logistics — explore how we engineer scalable systems with zero downtime.'}</p>
                    
                    <div class="client-pills-row">
                        ${proof.directoryCard?.clientPills ? proof.directoryCard.clientPills.map(p => `
                        <a href="${p.link}" class="client-pill" data-accent="${p.accentColor}">${p.name}</a>
                        `).join('') : ''}
                    </div>

                    <a href="${proof.directoryCard?.ctaLink || 'clients.html'}" class="featured-case-study-card__cta mt-4 inline-block">${proof.directoryCard?.ctaText || 'Explore All Case Studies →'}</a>
                </div>
            </div>

            <!-- Stat Highlights Row -->
            <div class="stat-highlights-row fade-in">
                ${proof.highlights ? proof.highlights.map(h => `
                <div class="stat-highlight" data-accent="${h.accentColor}">
                    ${h.badge || h.metric ? `
                    <div class="stat-highlight__meta">
                        ${h.badge ? `<span class="stat-highlight__badge">${h.badge}</span>` : ''}
                        ${h.metric ? `<span class="stat-highlight__metric">${h.metric}</span>` : ''}
                    </div>` : ''}
                    <div class="stat-highlight__label">${h.label}</div>
                    <a href="${h.link}" class="stat-highlight__client">${h.client} →</a>
                </div>
                `).join('') : ''}
            </div>
        </div>
    </section>
    ` : ''}

    <!-- ════════ AUDIENCE FINDER (SOLUTIONS BY BUSINESS STAGE) ════════ -->
    ${af ? `
    <section id="audience-finder" class="audience-finder fade-in home-section-shaded">
        <div class="container">
            <div class="section-header text-center">
                <span class="mini-title">${af.subtitle}</span>
                <h2 class="text-5xl mt-3">${af.title}</h2>
            </div>
            <div class="audience-tabs-bar" role="tablist">
                ${af.tabs.map((t, i) => `
                <button type="button" class="audience-tab-btn${i === 0 ? ' active' : ''}" role="tab" aria-selected="${i === 0}" data-audience-tab="${t.id}">${t.label}</button>`).join('')}
            </div>
            ${af.tabs.map((t, i) => `
            <div class="audience-panel ${i === 0 ? 'active' : ''}" id="panel-${t.id}" data-audience-panel="${t.id}">
                <div class="audience-panel-left">
                    <div class="audience-panel-intro">
                        <span class="audience-panel-intro-badge">${t.badge}</span>
                        <h3 class="audience-panel-title">${t.panel_title}</h3>
                        <p class="audience-panel-subtitle">${t.panel_subtitle}</p>
                    </div>
                    <div class="audience-solution-grid">
                        ${t.cards.map(c => `
                        <div class="audience-solution-card">
                            <span class="audience-solution-icon">${audienceIcons[c.icon_key] || ''}</span>
                            ${c.tag ? `<span class="audience-solution-tag">${c.tag}</span>` : ''}
                            <h4 class="audience-solution-title">${c.title}</h4>
                            <p class="audience-solution-desc">${c.desc}</p>
                        </div>`).join('')}
                    </div>
                    <div style="margin-top: 40px;">
                        <a href="${t.cta_href}" class="audience-panel-cta">${t.cta_text} →</a>
                    </div>
                </div>
                <div class="audience-panel-right">
                    ${t.showcase_tiles && t.showcase_tiles.length > 0 ? `
                    <div class="audience-multi-image-grid">
                        ${t.showcase_tiles.map(tile => `
                        <div class="audience-tile">
                            <img src="${tile.src}" alt="${tile.title}" loading="lazy" />
                            ${tile.tag ? `<span class="audience-tile-tag">${tile.tag}</span>` : ''}
                            <div class="audience-tile-overlay">
                                <strong>${tile.title}</strong>
                                <span>${tile.desc}</span>
                            </div>
                        </div>
                        `).join('')}
                    </div>
                    ` : (t.showcase_images && t.showcase_images.length > 0 ? `
                    <div class="audience-gallery-card" data-gallery-id="${t.id}">
                        <div class="audience-gallery-main">
                            ${t.showcase_images.map((img, idx) => `
                            <div class="audience-gallery-slide ${idx === 0 ? 'active' : ''}" data-slide-index="${idx}">
                                <img src="${img.src}" alt="${img.title || ''}" loading="lazy" />
                                ${img.tag ? `<span class="audience-gallery-tag">${img.tag}</span>` : ''}
                                <div class="audience-gallery-caption">
                                    <strong>${img.title}</strong>
                                    <span>${img.caption}</span>
                                </div>
                            </div>
                            `).join('')}
                        </div>
                        <div class="audience-gallery-nav">
                            ${t.showcase_images.map((img, idx) => `
                            <button type="button" class="audience-gallery-pill ${idx === 0 ? 'active' : ''}" data-slide-to="${idx}">
                                ${img.short_label || img.tag || img.title}
                            </button>
                            `).join('')}
                        </div>
                    </div>
                    ` : (t.image ? `
                    <div class="audience-panel-media">
                        <img src="${t.image}" alt="${t.image_alt || ''}" loading="lazy" onerror="this.parentElement.style.display='none'" />
                        ${t.image_caption ? `<span class="audience-panel-media-caption">${t.image_caption}</span>` : ''}
                    </div>
                    ` : ''))}

                    ${t.metrics_strip && !t.showcase_tiles && t.metrics_strip.length > 0 ? `
                    <div class="audience-metrics-strip">
                        ${t.metrics_strip.map(m => `
                        <div class="audience-metric-item">
                            <span class="ami-icon">${audienceIcons[m.icon] || m.icon}</span>
                            <div>
                                <strong>${m.title}</strong>
                                <p>${m.desc}</p>
                            </div>
                        </div>
                        `).join('')}
                    </div>
                    ` : ''}
                </div>

            </div>`).join('')}
        </div>
    </section>
    ` : ''}

    <!-- ════════ THE UN-AGENCY MANIFESTO (T-MOBILE STYLE) ════════ -->
    <section class="titan-manifesto fade-in home-section-shaded home-section-bordered-bottom">
        <div class="container">
            <div class="section-header max-w-800">
                <h4 class="mini-title">${un.subtitle || 'THE TRAI INC STANDARD'}</h4>
                <h2 class="massive-title text-left">${un.title || 'Engineering standards we don\'t cut corners on.'}</h2>
            </div>
            <div class="tmo-grid">
                ${un.cards ? un.cards.map(card => `
                <div class="tmo-card fade-in">
                    ${card.img ? `<div class="tmo-card-media"><img src="${card.img}" alt="" aria-hidden="true" class="tmo-card-img" loading="lazy" /></div>` : ''}
                    <div class="tmo-card-body">
                        <h3 class="tmo-card-title">${card.title}</h3>
                        <p class="tmo-card-desc">${card.desc}</p>
                    </div>
                </div>`).join('') : ''}
            </div>
        </div>
    </section>

    <!-- ════════ CAPABILITIES (VERIZON STYLE — BANNER + GRID) ════════ -->
    <section id="capabilities" class="cap-section fade-in">
        <div class="container">
            <div class="section-header text-center">
                <span class="mini-title">${cap.subtitle || 'CAPABILITIES &amp; SOLUTIONS'}</span>
                <h2 class="text-5xl mt-3">${cap.title || 'Engineered for Business Outcomes'}</h2>
            </div>
            <div class="cap-grid">
                ${cap.cards ? cap.cards.map(c => `
                <a href="${c.href}" class="cap-cell fade-in">
                    ${c.icon_key ? `<div class="cap-cell-header"><span class="cap-cell-icon">${audienceIcons[c.icon_key] || ''}</span><span class="cap-cell-arrow">›</span></div>` : ''}
                    <div class="cap-cell-content">
                        <h3 class="cap-cell-title">${c.title}</h3>
                        ${c.desc ? `<p class="cap-cell-desc">${c.desc}</p>` : ''}
                    </div>
                </a>`).join('') : ''}
            </div>
            ${sb && sb.card_title ? `
            <div class="svc-banner-wrap mt-15">
                <img src="${sb.image}" alt="" aria-hidden="true" class="svc-banner-img" loading="lazy" />
                <div class="svc-banner-card">
                    <h3 class="svc-banner-card-title">${sb.card_title}</h3>
                    <p class="svc-banner-card-desc">${sb.card_desc}</p>
                    <a href="${sb.card_href}" target="_blank" class="svc-banner-card-cta">${sb.card_cta}</a>
                </div>
            </div>` : ''}
        </div>
    </section>

    <!-- ════════ CONVERSION & SCOPE ESTIMATOR BLOCK ════════ -->
    <section class="compare-section fade-in">
        <div class="container conversion-split">
            <div class="conversion-left">
                <h4 class="mini-title">${conv.subtitle || 'TECHNICAL DISCOVERY'}</h4>
                <h2>${conv.title || 'Ready to architect your system?'}</h2>
                <p>${conv.description || 'Schedule a technical discovery session with our senior engineering architects. Architectural delivery roadmap delivered in 48 hours.'}</p>
                <a href="${conv.button_href || 'contact.html'}" class="btn-primary large">${conv.button_text || 'Schedule Technical Discovery →'}</a>
                
                <!-- Interactive Scope Estimator -->
                <div class="scope-estimator-widget mt-8" style="background: var(--bg-card); border: 1px solid var(--border-light); border-radius: 16px; padding: 24px; box-shadow: var(--shadow-sm); margin-top: 32px;">
                    <div style="margin-bottom: 16px;">
                        <span style="font-size: 11px; font-weight: 800; letter-spacing: 1px; color: var(--accent-color); text-transform: uppercase;">Interactive Scope Estimator</span>
                        <h4 style="font-size: 18px; margin: 6px 0 4px; font-weight: 700;">Calculate Architecture Bracket</h4>
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 14px;">
                        <div>
                            <span style="display: block; font-size: 12px; font-weight: 600; color: var(--text-muted); margin-bottom: 8px;">1. Select Architecture Type</span>
                            <div class="estimator-options" data-estimator-group="scope" style="display: flex; flex-wrap: wrap; gap: 6px;">
                                <button type="button" class="estimator-opt active" data-scope="mvp" data-weeks="3–5" data-cost="₹1.5L – ₹3L" data-team="1 Lead + 1 Senior" style="padding: 6px 12px; font-size: 12px; border-radius: 8px; border: 1px solid var(--border-light); background: var(--bg-card); cursor: pointer;">Production MVP / SaaS</button>
                                <button type="button" class="estimator-opt" data-scope="ai" data-weeks="4–7" data-cost="₹2.5L – ₹4.5L" data-team="1 AI Architect + 1 Senior" style="padding: 6px 12px; font-size: 12px; border-radius: 8px; border: 1px solid var(--border-light); background: var(--bg-card); cursor: pointer;">Autonomous AI Swarm</button>
                                <button type="button" class="estimator-opt" data-scope="cloud" data-weeks="5–8" data-cost="₹3.5L – ₹5.5L" data-team="1 Cloud Lead + 2 Seniors" style="padding: 6px 12px; font-size: 12px; border-radius: 8px; border: 1px solid var(--border-light); background: var(--bg-card); cursor: pointer;">Cloud Native (AWS/GCP)</button>
                                <button type="button" class="estimator-opt" data-scope="enterprise" data-weeks="8–12" data-cost="₹5L+" data-team="Dedicated Studio Team" style="padding: 6px 12px; font-size: 12px; border-radius: 8px; border: 1px solid var(--border-light); background: var(--bg-card); cursor: pointer;">Enterprise ERP / CRM</button>
                            </div>
                        </div>
                        <div>
                            <span style="display: block; font-size: 12px; font-weight: 600; color: var(--text-muted); margin-bottom: 8px;">2. Target Scale</span>
                            <div class="estimator-options" data-estimator-group="scale" style="display: flex; flex-wrap: wrap; gap: 6px;">
                                <button type="button" class="estimator-opt active" data-scale="standard" style="padding: 6px 12px; font-size: 12px; border-radius: 8px; border: 1px solid var(--border-light); background: var(--bg-card); cursor: pointer;">Standard (1–50k Users)</button>
                                <button type="button" class="estimator-opt" data-scale="high" style="padding: 6px 12px; font-size: 12px; border-radius: 8px; border: 1px solid var(--border-light); background: var(--bg-card); cursor: pointer;">High Concurrency (50k–500k)</button>
                                <button type="button" class="estimator-opt" data-scale="enterprise" style="padding: 6px 12px; font-size: 12px; border-radius: 8px; border: 1px solid var(--border-light); background: var(--bg-card); cursor: pointer;">Zero-Trust Multi-Region</button>
                            </div>
                        </div>
                    </div>
                    <div style="margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--border-light); display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                        <div>
                            <span style="font-size: 11px; color: var(--text-muted); display: block;">Estimated Timeline</span>
                            <strong id="estimator-weeks" style="font-size: 15px; color: var(--text-main);">3–5 Sprints</strong>
                        </div>
                        <div>
                            <span style="font-size: 11px; color: var(--text-muted); display: block;">Estimated Sprint Scope</span>
                            <strong id="estimator-cost" style="font-size: 15px; color: var(--accent-color);">₹1.5L – ₹3L</strong>
                        </div>
                    </div>
                </div>

            </div>
            <div class="conversion-right">
                <div class="stepper">
                    ${conv.steps ? conv.steps.map(s => `
                    <div class="stepper-step">
                        <h3 class="stepper-title">${s.title}</h3>
                        <p class="stepper-desc">${s.desc}</p>
                    </div>`).join('') : ''}
                </div>
            </div>
        </div>
    </section>

    ${renderFaq(data.faq)}
    `;
}

function renderAbout(data) {
    return `
    <!-- ════════ HERO — SPLIT (IDENTITY) ════════ -->
    <section class="about-hero">
        <div class="about-hero-split">
            <div class="about-hero-left">
                <p class="about-hero-eyebrow">${data.header.eyebrow}</p>
                <h1 class="about-hero-title">${data.header.title.replace(/\n/g, '<br>')}</h1>
                <p class="about-hero-desc">${data.header.description}</p>
                <a href="#team" class="btn-primary large about-hero-cta">Meet the Team</a>
            </div>
            <div class="about-hero-right">
                <img src="/img/about_hero_team.png" alt="Trai Inc engineering team collaborating in office" class="about-hero-img" loading="eager" fetchpriority="high">
            </div>
        </div>
    </section>

    <!-- ════════ STATS BAR ════════ -->
    <section class="about-stats">
        <div class="container">
            <div class="about-stats-row">
                ${data.numbers.stats.map(s => `
                <div class="about-stat fade-in">
                    <span class="about-stat-value">${s.value}</span>
                    <span class="about-stat-label">${s.label}</span>
                </div>`).join('')}
            </div>
        </div>
    </section>

    <!-- ════════ MISSION / VISION / VALUES ════════ -->
    <section class="about-purpose">
        <div class="container">
            <div class="section-header center fade-in">
                <h4 class="mini-title">${data.purpose.subtitle}</h4>
                <h2>Mission, Vision & Values</h2>
            </div>
            <div class="about-purpose-cards fade-in">
                <div class="about-purpose-card about-purpose-mission">
                    <span class="about-purpose-icon">${renderVectorIcon(data.purpose.mission.icon)}</span>
                    <h3 class="about-purpose-label">${data.purpose.mission.label}</h3>
                    <p class="about-purpose-text">${data.purpose.mission.text}</p>
                </div>
                <div class="about-purpose-card about-purpose-vision">
                    <span class="about-purpose-icon">${renderVectorIcon(data.purpose.vision.icon)}</span>
                    <h3 class="about-purpose-label">${data.purpose.vision.label}</h3>
                    <p class="about-purpose-text">${data.purpose.vision.text}</p>
                </div>
            </div>
            <div class="about-values-grid">
                ${data.purpose.values.map(v => `
                <div class="about-value-card fade-in">
                    <div class="about-value-icon">${renderVectorIcon(v.icon)}</div>
                    <h4 class="about-value-title">${v.title}</h4>
                    <p class="about-value-desc">${v.desc}</p>
                </div>`).join('')}
            </div>
        </div>
    </section>

    <!-- ════════ TEAM ════════ -->
    <section id="team" class="about-team">
        <div class="container">
            <div class="section-header center fade-in">
                <h4 class="mini-title">${data.team.subtitle}</h4>
                <h2>${data.team.title}</h2>
            </div>

            <!-- ── Founders & Directors (with photos) ── -->
            <div class="team-founders-grid">
                ${data.team.members.filter(m => m.tier === 'founder').map(m => `
                <div class="team-founder-card fade-in">
                    <div class="team-founder-photo">
                        <img src="${m.image}" alt="${m.name}" loading="lazy">
                    </div>
                    <div class="team-founder-info">
                        <h3 class="team-founder-name">${m.name}</h3>
                        <p class="team-founder-role">${m.role}</p>
                        <span class="team-founder-region">${m.region}</span>
                        ${m.email ? `<a href="mailto:${m.email}" class="team-email-link" title="${m.email}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg></a>` : ''}
                    </div>
                </div>`).join('')}
            </div>

            <!-- ── Senior Leadership (no photos) ── -->
            <div class="team-tier-block fade-in">
                <h3 class="team-tier-label">Senior Leadership</h3>
                <div class="team-leaders-grid">
                    ${data.team.members.filter(m => m.tier === 'leadership').map(m => `
                    <div class="team-leader-card">
                        <div class="team-leader-accent"></div>
                        <div class="team-leader-body">
                            <h4 class="team-leader-name">${m.name}</h4>
                            <p class="team-leader-role">${m.role}</p>
                            <div class="team-leader-meta">
                                <span class="team-leader-region">${m.region}</span>
                                ${m.email ? `<a href="mailto:${m.email}" class="team-email-link" title="${m.email}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg></a>` : ''}
                            </div>
                        </div>
                    </div>`).join('')}
                </div>
            </div>


        </div>
    </section>

    <!-- ════════ HOW WE WORK — BENTO ════════ -->
    <section class="about-work">
        <div class="container">
            <div class="section-header center fade-in">
                <h4 class="mini-title">${data.model.subtitle}</h4>
                <h2>${data.model.title}</h2>
                <p class="about-work-desc">${data.model.description}</p>
            </div>
            <div class="about-work-grid">
                ${data.model.advantages.map(a => `
                <div class="about-work-card fade-in">
                    <div class="about-work-icon">${renderVectorIcon(a.icon)}</div>
                    <h3 class="about-work-card-title">${a.title}</h3>
                    <p class="about-work-card-desc">${a.desc}</p>
                </div>`).join('')}
            </div>
        </div>
    </section>

    <!-- ════════ TIMELINE — MILESTONE CARDS ════════ -->
    <section class="about-timeline">
        <div class="container">
            <div class="section-header center fade-in">
                <h4 class="mini-title">${data.timeline.subtitle}</h4>
                <h2>${data.timeline.title}</h2>
            </div>
            <div class="about-timeline-track">
                ${data.timeline.milestones.map(m => `
                <div class="about-milestone fade-in">
                    <div class="about-milestone-dot"></div>
                    <div class="about-milestone-card">
                        <span class="about-milestone-year">${m.year}</span>
                        <h3 class="about-milestone-title">${m.title}</h3>
                        <p class="about-milestone-desc">${m.desc}</p>
                    </div>
                </div>`).join('')}
            </div>
        </div>
    </section>

    ${renderFaq(data.faq)}

    <!-- ════════ CTA ════════ -->
    <section class="about-cta-section">
        <div class="container">
            <div class="about-cta-card fade-in">
                <div class="about-cta-glow"></div>
                <h2 class="about-cta-title">${data.cta.title}</h2>
                <p class="about-cta-desc">${data.cta.description}</p>
                <a href="contact.html" class="btn-primary large about-cta-btn">${data.cta.button_text}</a>
            </div>
        </div>
    </section>
    `;
}

function renderIncubation(data) {
    return `
    <header class="incub-hero fade-in">
        <div class="container max-w-900 mx-auto text-center section-pad-xl">
            <h4 class="mini-title">${data.hero.subtitle}</h4>
            <h1 class="main-heading">${data.hero.title}</h1>
            <p class="incub-hero-desc">${data.hero.description}</p>
            <a href="contact.html" class="btn-primary large">${data.cta.button_text}</a>
            <p class="incub-scarcity">${data.scarcity || ''}</p>
        </div>
    </header>

    <section class="section-card-band">
        <div class="container">
            <div class="flex-center-wrap gap-15">
                ${data.stats.map(s => `
                <div class="fade-in">
                    <h3 class="incub-stat-value">${s.value}</h3>
                    <p class="incub-stat-label">${s.label}</p>
                </div>`).join('')}
            </div>
        </div>
    </section>

    <section class="section-pad-lg">
        <div class="container">
            <div class="section-header center fade-in">
                <h4 class="mini-title">INCUBATION TRACKS</h4>
                <h2>Choose the track that matches your stage</h2>
            </div>
            <div class="grid-2 mt-12 gap-10">
                ${data.programs.map(p => `
                <div class="spec-card fade-in spec-card-tall">
                    <div class="incub-program-icon">${p.icon}</div>
                    <h3 class="incub-program-title">${p.title}</h3>
                    <span class="incub-program-duration">⏱ ${p.duration}</span>
                    <p class="incub-program-desc">${p.desc}</p>
                    <ul class="list-none p-0">
                        ${p.includes.map(i => `<li class="incub-check-item"><span class="incub-check-icon">✔</span> ${i}</li>`).join('')}
                    </ul>
                </div>`).join('')}
            </div>
        </div>
    </section>

    <section class="section-pad-lg bg-darker">
        <div class="container">
            <div class="section-header center fade-in">
                <h4 class="mini-title">WHAT YOU GET</h4>
                <h2>Everything a founder needs to ship and scale</h2>
            </div>
            <div class="grid-3 mt-12">
                ${data.what_you_get.map(item => `
                <div class="spec-card fade-in p-10 text-center">
                    <div class="incub-feature-icon">${item.icon}</div>
                    <h3 class="incub-feature-title">${item.title}</h3>
                    <p class="incub-feature-desc">${item.desc}</p>
                </div>`).join('')}
            </div>
        </div>
    </section>

    <section class="section-pad-lg">
        <div class="container">
            <div class="section-header center fade-in">
                <h4 class="mini-title">HOW IT WORKS</h4>
                <h2>From application to launch in 4 steps</h2>
            </div>
            <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 30px; margin-top: 50px;" class="incub-process-grid">
                ${data.process.map(step => `
                <div class="fade-in" style="text-align: center; padding: 30px;">
                    <div class="incub-process-step">${step.step}</div>
                    <h3 class="incub-process-title">${step.title}</h3>
                    <p class="incub-process-desc">${step.desc}</p>
                </div>`).join('')}
            </div>
        </div>
    </section>

    <section class="section-pad-lg bg-darker">
        <div class="container max-w-800">
            <div class="section-header center fade-in">
                <h4 class="mini-title">IDEAL CANDIDATE</h4>
                <h2>${data.ideal_founder.title}</h2>
            </div>
            <div class="spec-card fade-in" style="padding: 50px; margin-top: 40px;">
                <ul class="list-none p-0">
                    ${data.ideal_founder.traits.map(t => `
                    <li class="incub-trait-item">
                        <span class="incub-trait-arrow">→</span>
                        <span class="incub-trait-text">${t}</span>
                    </li>`).join('')}
                </ul>
            </div>
        </div>
    </section>

    <section class="section-pad">
        <div class="container">
            <div class="spec-card fade-in" style="padding: 80px 60px; text-align: center; border-radius: 30px; position: relative; overflow: hidden; margin-bottom: 40px;">
                <div style="position: absolute; top: -100px; right: -100px; width: 300px; height: 300px; background: var(--brand-gradient); filter: blur(150px); opacity: 0.15; border-radius: 50%;"></div>
                <div style="position: absolute; bottom: -80px; left: -80px; width: 250px; height: 250px; background: var(--accent-glow); filter: blur(120px); opacity: 0.2; border-radius: 50%;"></div>
                <h2 class="incub-cta-title">${data.cta.title}</h2>
                <p class="incub-cta-desc">${data.cta.description}</p>
                <a href="contact.html" class="btn-primary large" style="position: relative;">${data.cta.button_text}</a>
            </div>
            
            ${data.external_cta ? `
            <div class="spec-card fade-in" style="padding: 60px 40px; text-align: center; border-radius: 20px; border: 1px solid var(--border-light); background: var(--bg-card);">
                <h3 class="incub-ext-title">${data.external_cta.title}</h3>
                <p class="incub-ext-desc">${data.external_cta.description}</p>
                <a href="${data.external_cta.button_href}" target="_blank" rel="noopener" class="btn-secondary">${data.external_cta.button_text}</a>
            </div>
            ` : ''}
        </div>
    </section>
    `;
}

function renderCareers(data) {
    return `
    <section class="msme-hero service-hero-clean fade-in">
        <div class="msme-hero-inner">
            <div>
                <div class="msme-badge">${data.header.subtitle}</div>
                <h1>${data.header.title}</h1>
                <p class="msme-hero-sub">${data.header.description}</p>
                <div class="hero-cta-row">
                    <a href="#openings" class="btn-primary large">View Open Positions</a>
                </div>
                <div class="hero-trust">
                    <div class="hero-trust-avatars">
                        <span class="trust-avatar trust-avatar-1">T</span>
                        <span class="trust-avatar trust-avatar-2">R</span>
                        <span class="trust-avatar trust-avatar-3">A</span>
                        <span class="trust-avatar trust-avatar-4">I</span>
                    </div>
                    <span class="hero-trust-text">Join <strong>12+ freelancers</strong> in our network</span>
                </div>
            </div>
            <div class="hero-mockup service-hero-mockup">
                <div class="service-hero-screenshot-wrap">
                    <img src="${data.hero_image || 'assets/ui-mockups/hero_code_editor.png'}" alt="${data.hero_image_alt || 'Careers at Trai Inc'}" class="service-hero-screenshot" />
                </div>
                ${data.hero_cards ? data.hero_cards.map((c, i) => `
                <div class="float-card float-card-${i+1}">
                    <div class="fc-icon">${c.icon}</div>
                    <div class="fc-label">${c.label}</div>
                    <div class="fc-value ${c.active ? 'fc-value-active' : ''}">${c.value}</div>
                </div>`).join('') : ''}
            </div>
        </div>
    </section>

    ${data.stats ? `
    <section class="service-stats-section fade-in">
        <div class="container service-stats-row">
            ${data.stats.map(s => `<div>
                <h3 class="service-stats-value">${s.value}</h3>
                <p class="service-stats-label">${s.label}</p>
            </div>`).join('')}
        </div>
    </section>` : ''}

    <section class="container fade-in" style="padding: 80px 24px;">
        <div class="section-header center">
            <h4 class="mini-title">${data.values.subtitle}</h4>
            <h2>${data.values.title}</h2>
        </div>
        <div class="bento-grid" style="grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px;">
            ${data.values.items.map(v => `
            <div class="bento-card fade-in">
                <div class="bento-icon">${v.icon}</div>
                <h3 class="bento-title">${v.title}</h3>
                <p class="bento-desc">${v.desc}</p>
            </div>`).join('')}
        </div>
    </section>

    <section class="container fade-in" style="padding: 40px 24px 80px;">
        <div class="section-header center">
            <h4 class="mini-title">${data.benefits.subtitle}</h4>
            <h2>${data.benefits.title}</h2>
        </div>
        <div class="bento-grid" style="grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px;">
            ${data.benefits.items.map(b => `
            <div class="bento-card fade-in">
                <div class="bento-icon">${b.icon}</div>
                <h3 class="bento-title">${b.title}</h3>
                <p class="bento-desc">${b.desc}</p>
            </div>`).join('')}
        </div>
    </section>

    <section id="openings" class="container fade-in" style="padding: 40px 24px 80px; scroll-margin-top: 80px;">
        <div class="section-header center">
            <h4 class="mini-title">${data.openings.title}</h4>
        </div>

        ${data.openings.sections.map(section => `
        <div class="careers-opening-block">
            <div class="careers-opening-header">
                <h2 class="careers-opening-category">${section.category}</h2>
                <p class="careers-opening-subtitle">${section.subtitle}</p>
            </div>

            <div class="careers-jobs-grid ${section.category.includes('Experts') ? 'experts-grid' : 'intern-grid'}">
                ${section.jobs.map(job => `
                <div class="bento-card fade-in careers-job-card">
                    <div>
                        <h3 class="careers-job-title">${job.title}</h3>
                        <div class="careers-job-tags">
                            <span class="careers-job-tag">${job.location}</span>
                            <span class="careers-job-tag">${job.type}</span>
                        </div>
                        <p class="careers-job-desc">${job.desc}</p>
                        
                        ${job.tools ? `
                        <div class="curriculum-section">
                            <h4 class="curriculum-title">Core AI Tools</h4>
                            <div class="tools-grid">
                                ${job.tools.map(tool => `
                                <div class="tool-item">
                                    <img src="${tool.logo}" class="tool-logo" alt="${tool.name}" />
                                    <span class="tool-name">${tool.name}</span>
                                </div>`).join('')}
                            </div>
                        </div>` : ''}

                        ${job.skills ? `
                        <div class="curriculum-section" style="border-top: none; padding-top: 0; margin-top: 0;">
                            <h4 class="curriculum-title">Skills you will Gain</h4>
                            <div class="core-tools-list">
                                ${job.skills.map(skill => `<span class="tool-chip">${skill}</span>`).join('')}
                            </div>
                        </div>` : ''}

                        ${job.curriculum ? `
                        <div class="curriculum-section" style="border-top: none; padding-top: 0; margin-top: 0;">
                            <h4 class="curriculum-title">Certifications you will Earn</h4>
                            <div class="curriculum-grid">
                                ${job.curriculum.map(c => `
                                <div class="course-card">
                                    <img src="${c.logo}" class="course-logo" alt="${c.provider}" />
                                    <div class="course-info">
                                        <p class="course-name">${c.name}</p>
                                        <p class="course-provider">${c.provider}</p>
                                    </div>
                                </div>`).join('')}
                            </div>
                        </div>` : ''}
                        
                        ${job.earned_badges ? `
                        <div class="badges-section">
                            <h4 class="curriculum-title">Badges Earned</h4>
                            <div class="badges-list">
                                ${job.earned_badges.map(b => `
                                <div class="badge-earned">
                                    <span class="badge-icon">⭐</span>
                                    <span>${b}</span>
                                </div>`).join('')}
                            </div>
                        </div>` : ''}
                    </div>
                    <div style="margin-top: 24px;">
                        <a href="${job.button_href || 'mailto:careers@traiinc.com?subject=Job Application'}" class="btn-secondary" style="width: 100%; text-align: center;">${job.button_text || 'Apply Now'}</a>
                    </div>
                </div>`).join('')}
            </div>

            <div class="careers-apply-row">
                <a href="${section.apply_link}" target="_blank" class="btn-primary large">${section.apply_text}</a>
            </div>
        </div>`).join('')}
    </section>

    ${renderFaq(data.faq)}

    <section class="services-cta fade-in" style="padding: 80px 24px; text-align: center;">
        <div class="container" style="background: var(--bg-darker); border-radius: 40px; padding: 80px 60px; border: 1px solid var(--bg-light); position: relative; overflow: hidden;">
            <div style="position: absolute; top: -100px; right: -100px; width: 300px; height: 300px; background: var(--brand-gradient); filter: blur(150px); opacity: 0.2; border-radius: 50%;"></div>
            <h2 style="margin-bottom: 16px;">Ready to build with us?</h2>
            <p style="color: var(--text-muted); max-width: 500px; margin: 0 auto 32px;">Join a network of elite freelancers shipping production code for India's fastest-growing companies.</p>
            <a href="mailto:support@traiinc.com" class="btn-primary large">Send Your Portfolio →</a>
        </div>
    </section>
    `;
}
function renderPartner(data) {
    return `
    <!-- ════════ HERO — SPLIT ════════ -->
    <section class="ptr-hero">
        <div class="ptr-hero-split">
            <div class="ptr-hero-left">
                <p class="ptr-hero-eyebrow">${data.header.eyebrow}</p>
                <h1 class="ptr-hero-title">${data.header.title.replace(/\n/g, '<br>')}</h1>
                <p class="ptr-hero-desc">${data.header.description}</p>
                <a href="${data.header.cta_href}" class="btn-primary large ptr-hero-cta">${data.header.cta_text}</a>
            </div>
            <div class="ptr-hero-right">
                <div class="ptr-hero-visual">
                    <div class="ptr-hero-blob ptr-hero-blob-1"></div>
                    <div class="ptr-hero-blob ptr-hero-blob-2"></div>
                    <div class="ptr-hero-ring"></div>
                    <div class="ptr-hero-stat-float ptr-hero-float-1">
                        <span class="ptr-float-value">10–15%</span>
                        <span class="ptr-float-label">Commission</span>
                    </div>
                    <div class="ptr-hero-stat-float ptr-hero-float-2">
                        <span class="ptr-float-value">138+</span>
                        <span class="ptr-float-label">Projects Delivered</span>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- ════════ TRUST BAR ════════ -->
    <section class="ptr-trust-bar">
        <div class="container">
            <div class="ptr-trust-row">
                ${data.trust.stats.map(s => `
                <div class="ptr-trust-stat fade-in">
                    <span class="ptr-trust-value">${s.value}</span>
                    <span class="ptr-trust-label">${s.label}</span>
                </div>`).join('')}
            </div>
        </div>
    </section>

    <!-- ════════ VALUE PROPS ════════ -->
    <section class="ptr-value">
        <div class="container">
            <div class="section-header center fade-in">
                <h4 class="mini-title">${data.value.subtitle}</h4>
                <h2>${data.value.title}</h2>
                <p class="ptr-value-desc">${data.value.description}</p>
            </div>
            <div class="ptr-value-grid">
                ${data.value.points.map(p => `
                <div class="ptr-value-card fade-in">
                    <div class="ptr-value-icon">${renderVectorIcon(p.icon)}</div>
                    <h3 class="ptr-value-card-title">${p.title}</h3>
                    <p class="ptr-value-card-desc">${p.desc}</p>
                </div>`).join('')}
            </div>
        </div>
    </section>

    <!-- ════════ PARTNERSHIP MODELS ════════ -->
    <section id="models" class="ptr-models">
        <div class="container">
            <div class="section-header center fade-in">
                <h4 class="mini-title">${data.models.subtitle}</h4>
                <h2>${data.models.title}</h2>
            </div>
            <div class="ptr-models-grid">
                ${data.models.tiers.map((t, i) => `
                <div class="ptr-model-card fade-in${i === 0 ? ' ptr-model-featured' : ''}">
                    ${t.badge ? `<span class="ptr-model-badge">${t.badge}</span>` : ''}
                    <div class="ptr-model-icon">${renderVectorIcon(t.icon)}</div>
                    <h3 class="ptr-model-title">${t.title}</h3>
                    <p class="ptr-model-ideal">${t.ideal_for}</p>
                    <p class="ptr-model-desc">${t.desc}</p>
                    <ul class="ptr-model-benefits">
                        ${t.benefits.map(b => `
                        <li class="ptr-model-benefit">
                            <span class="ptr-model-check"><svg viewBox="0 0 12 12" fill="none"><path d="M2.5 6.5L5 9l4.5-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
                            <span>${b}</span>
                        </li>`).join('')}
                    </ul>
                </div>`).join('')}
            </div>
        </div>
    </section>

    <!-- ════════ TRUST SIGNALS ════════ -->
    <section class="ptr-proof">
        <div class="container">
            <div class="section-header center fade-in">
                <h4 class="mini-title">${data.proof.subtitle}</h4>
                <h2>${data.proof.title}</h2>
            </div>
            <div class="ptr-proof-grid">
                ${data.proof.items.map(p => `
                <div class="ptr-proof-item fade-in">
                    <span class="ptr-proof-metric">${p.metric}</span>
                    <p class="ptr-proof-text">${p.text}</p>
                </div>`).join('')}
            </div>
        </div>
    </section>

    <!-- ════════ IDEAL PARTNERS ════════ -->
    <section class="ptr-ideal">
        <div class="container">
            <div class="section-header center fade-in">
                <h4 class="mini-title">${data.ideal.subtitle}</h4>
                <h2>${data.ideal.title}</h2>
            </div>
            <div class="ptr-ideal-grid">
                ${data.ideal.list.map(item => `
                <div class="ptr-ideal-item fade-in">
                    <span class="ptr-ideal-icon">${renderVectorIcon(item.icon)}</span>
                    <span class="ptr-ideal-text">${item.text}</span>
                </div>`).join('')}
            </div>
        </div>
    </section>

    <!-- ════════ PROCESS ════════ -->
    <section class="ptr-process">
        <div class="container">
            <div class="section-header center fade-in">
                <h4 class="mini-title">${data.process.subtitle}</h4>
                <h2>${data.process.title}</h2>
            </div>
            <div class="ptr-process-track">
                ${data.process.steps.map(s => `
                <div class="ptr-process-step fade-in">
                    <div class="ptr-process-dot"></div>
                    <div class="ptr-process-card">
                        <span class="ptr-process-number">${s.number}</span>
                        <h3 class="ptr-process-title">${s.title}</h3>
                        <p class="ptr-process-desc">${s.desc}</p>
                    </div>
                </div>`).join('')}
            </div>
        </div>
    </section>

    ${renderFaq(data.faq)}

    <!-- ════════ CTA ════════ -->
    <section class="ptr-cta-section">
        <div class="container">
            <div class="ptr-cta-card fade-in">
                <div class="ptr-cta-glow"></div>
                <h2 class="ptr-cta-title">${data.cta.title}</h2>
                <p class="ptr-cta-desc">${data.cta.description}</p>
                <div class="ptr-cta-buttons">
                    <a href="${data.cta.button_href}" target="_blank" class="btn-primary large">${data.cta.button_text}</a>
                    <a href="${data.cta.whatsapp_href}" target="_blank" class="whatsapp-btn">${data.cta.whatsapp_text}</a>
                </div>
            </div>
        </div>
    </section>
    `;
}

function renderContact(data) {
    return `
    <!-- ═══ HERO ═══ -->
    <section class="cf-hero-wrapper contact-hero-wrapper">
        <div class="contact-hero-mesh" aria-hidden="true"></div>

        <div class="cf-hero-content fade-in">
            <div class="biz-badge contact-hero-badge">${data.hero.badge}</div>
            <h1 class="contact-hero-title">${data.hero.title}</h1>
            <p class="contact-hero-desc">${data.hero.description}</p>
        </div>
    </section>

    <!-- ═══ CONTACT SPLIT SECTION ═══ -->
    <section class="container fade-in contact-split-section">
        <div class="contact-split">

            <!-- Left Column — Contact Info -->
            <div class="contact-info-card">
                <h3>${data.info.title}</h3>

                ${data.info.items.map(item => `
                    <div class="contact-detail">
                        <div class="contact-detail-icon">${audienceIcons[item.icon_key] || ''}</div>
                        <div class="contact-detail-text">
                            <h4>${item.label}</h4>
                            <p>${item.value}</p>
                        </div>
                    </div>
                `).join('')}
            </div>

            <!-- Right Column — Quick Actions -->
            <div class="contact-form-card contact-form-card-flex">
                <div class="contact-action-block">
                    <div class="contact-action-icon">${audienceIcons.whatsapp}</div>
                    <h3 class="contact-action-title">Chat on WhatsApp</h3>
                    <p class="contact-action-desc">Message our founders directly — typical response in under 30 minutes during business hours.</p>
                    <a href="${data.info.whatsapp_url}" target="_blank" rel="noopener noreferrer" class="whatsapp-btn contact-action-btn">
                        <span class="whatsapp-btn-icon">${audienceIcons.whatsapp}</span>
                        Start Chat
                    </a>
                </div>
            </div>

        </div>
    </section>

    <!-- ═══ DETAILED FORM SECTION ═══ -->
    <section class="container fade-in contact-form-section">
        <div class="contact-form-wrapper">
            <div class="contact-form-header">
                <h3 class="contact-form-title">${data.form.title}</h3>
                <p class="contact-form-note">${data.form.note}</p>
            </div>
            <form id="contactForm" action="/api/contact" method="POST" class="contact-form">
                <!-- Honeypot field (hidden from legitimate users, filled by bots) -->
                <input type="text" name="website_url" style="display:none" tabindex="-1" autocomplete="off">

                <div class="contact-form-row">
                    ${data.form.fields.slice(0, 2).map(f => `
                        <div class="contact-field">
                            <label for="${f.id}" class="contact-field-label">${f.label} ${f.required ? '<span class="contact-required">*</span>' : ''}</label>
                            <input type="${f.type}" id="${f.id}" name="${f.name}" placeholder="${f.placeholder}" ${f.required ? 'required' : ''} class="contact-field-input">
                        </div>
                    `).join('')}
                </div>
                <div class="contact-form-row">
                    ${data.form.fields.slice(2, 4).map(f => `
                        <div class="contact-field">
                            <label for="${f.id}" class="contact-field-label">${f.label} ${f.required ? '<span class="contact-required">*</span>' : ''}</label>
                            <input type="${f.type}" id="${f.id}" name="${f.name}" placeholder="${f.placeholder}" ${f.required ? 'required' : ''} class="contact-field-input">
                        </div>
                    `).join('')}
                </div>

                <div class="contact-form-row">
                    ${data.form.project_track ? `
                    <div class="contact-field">
                        <label for="${data.form.project_track.id}" class="contact-field-label">${data.form.project_track.label} <span class="contact-required">*</span></label>
                        <select id="${data.form.project_track.id}" name="${data.form.project_track.name}" required class="contact-field-input contact-field-select">
                            ${data.form.project_track.options.map(opt => `
                                <option value="${opt.value}" ${opt.disabled ? 'disabled' : ''} ${opt.selected ? 'selected' : ''}>${opt.label}</option>
                            `).join('')}
                        </select>
                    </div>` : ''}

                    ${data.form.meeting_mode ? `
                    <div class="contact-field">
                        <label for="${data.form.meeting_mode.id}" class="contact-field-label">${data.form.meeting_mode.label} <span class="contact-required">*</span></label>
                        <select id="${data.form.meeting_mode.id}" name="${data.form.meeting_mode.name}" required class="contact-field-input contact-field-select">
                            ${data.form.meeting_mode.options.map(opt => `
                                <option value="${opt.value}" ${opt.disabled ? 'disabled' : ''} ${opt.selected ? 'selected' : ''}>${opt.label}</option>
                            `).join('')}
                        </select>
                    </div>` : ''}
                </div>

                <div class="contact-field">
                    <label for="${data.form.budget.id}" class="contact-field-label">${data.form.budget.label} <span class="contact-required">*</span></label>
                    <select id="${data.form.budget.id}" name="${data.form.budget.name}" required class="contact-field-input contact-field-select">
                        ${data.form.budget.options.map(opt => `
                            <option value="${opt.value}" ${opt.disabled ? 'disabled' : ''} ${opt.selected ? 'selected' : ''}>${opt.label}</option>
                        `).join('')}
                    </select>
                </div>

                ${data.form.services ? `
                <div class="contact-field">
                    <label class="contact-field-label">${data.form.services.label}</label>
                    <div class="contact-services-grid">
                        ${data.form.services.groups.map(group => `
                            <div class="contact-services-group">
                                <span class="contact-services-group-label">${group.label}</span>
                                ${group.options.map(opt => `
                                    <label class="contact-service-chip">
                                        <input type="checkbox" name="services" value="${opt.value}">
                                        <span class="contact-chip-text">${opt.label}</span>
                                    </label>
                                `).join('')}
                            </div>
                        `).join('')}
                    </div>
                </div>
                ` : ''}

                <div class="contact-field">
                    <label for="${data.form.message.id}" class="contact-field-label">${data.form.message.label} <span class="contact-required">*</span></label>
                    <textarea id="${data.form.message.id}" name="${data.form.message.name}" placeholder="${data.form.message.placeholder}" required class="contact-field-input contact-field-textarea"></textarea>
                </div>

                <div class="cf-turnstile" data-sitekey="0x4AAAAAAD8x-QU2EEmiGyft" data-action="turnstile-spin-v2" data-theme="auto"></div>

                <button type="submit" id="contactSubmitBtn" class="btn-primary large contact-submit-btn">${data.form.button}</button>
                <div id="formResult" style="display:none;margin-top:1rem;font-weight:500;"></div>
            </form>
        </div>
    </section>

    <!-- ═══ GLOBAL OFFICES SECTION ═══ -->
    <section class="contact-location-section">
        <div class="container contact-location-container">
            <div class="section-header center fade-in" style="margin-bottom: 44px;">
                <h4 class="mini-title">Global Presence</h4>
                <h2>Our Offices &amp; Studios</h2>
                <p style="color: var(--text-muted); max-width: 640px; margin: 12px auto 0; font-size: var(--text-base);">From our engineering headquarters in India to regional delivery hubs across Africa, we are positioned to support clients globally.</p>
            </div>
            <div class="contact-offices-grid">
                ${(data.offices || [
                    { city: "Lucknow", country: "India", tag: "Headquarters", flag: "🇮🇳", address: "B-2, 11th Floor, DLF MyPad, Opposite Hyatt Regency, Vibhuti Khand, Gomti Nagar, Lucknow, UP 226010", hours: "Mon–Sat, 10am–7pm IST", map_url: "https://www.google.com/maps?q=Trai+Inc+Lucknow" },
                    { city: "Bengaluru", country: "India", tag: "Tech Hub", flag: "🇮🇳", address: "660, 2nd Floor, 100 Feet Road, Indiranagar, Bengaluru – 560038", hours: "Mon–Sat, 10am–7pm IST", map_url: "https://www.google.com/maps?q=660+100+Feet+Road+Indiranagar+Bengaluru+560038" },
                    { city: "Cape Town", country: "South Africa", tag: "Regional Office", flag: "🇿🇦", address: "WeWork, 80 Strand Street, Cape Town, WC 8001", hours: "Mon–Fri, 9am–6pm SAST", map_url: "https://www.google.com/maps?q=WeWork+80+Strand+Street+Cape+Town+8001" },
                    { city: "Lusaka", country: "Zambia", tag: "Regional Office", flag: "🇿🇲", address: "Green Park Estate, Off Kafue Road, Lilayi, Lusaka 10101, Zambia", hours: "Mon–Fri, 8am–5pm CAT", map_url: "https://www.google.com/maps?q=Green+Park+Estate+Off+Kafue+Road+Lilayi+Lusaka+10101+Zambia" }
                ]).map(office => `
                <div class="contact-office-card fade-in">
                    <div class="contact-office-card-top">
                        <div class="contact-office-header">
                            <span class="contact-office-flag">${office.flag || '📍'}</span>
                            <div class="contact-office-titles">
                                <h3 class="contact-office-city">${office.city}, <span class="contact-office-country">${office.country}</span></h3>
                                <span class="contact-office-tag">${office.tag}</span>
                            </div>
                        </div>
                        <p class="contact-office-addr">${office.address}</p>
                    </div>
                    <div class="contact-office-card-bottom">
                        <span class="contact-location-badge"><span class="contact-badge-icon">${audienceIcons.clock}</span> ${office.hours}</span>
                        <a href="${office.map_url}" target="_blank" rel="noopener noreferrer" class="contact-office-map-link">
                            Directions <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17l9.2-9.2M17 17V8H8"/></svg>
                        </a>
                    </div>
                </div>
                `).join('')}
            </div>
        </div>
    </section>

    <!-- ═══ GRAND CTA ═══ -->
    <section class="grand-cta fade-in">
        <div class="container">
            <div class="grand-cta-inner">
                <h2>${data.grand_cta.title}</h2>
                <p>${data.grand_cta.description}</p>
                <a href="${data.grand_cta.url}" target="_blank" class="btn-primary contact-grand-cta-btn">${data.grand_cta.button_text}</a>
            </div>
        </div>
    </section>
    `;
}
function renderSolutions(data) {
    return `
    <section class="cf-hero-wrapper solutions-hero-wrapper">
        <div class="solutions-hero-mesh" aria-hidden="true"></div>
        <div class="cf-hero-content fade-in">
            <h4 class="mini-title">${data.header.subtitle}</h4>
            <h1 class="solutions-header-title">${data.header.title.replace('modern businesses', '<em class="hero-cosmos-ai">modern businesses</em>')}</h1>
            <p class="solutions-header-desc">${data.header.description}</p>
        </div>
    </section>

    ${data.categories.map((cat, ci) => `
    <section class="${ci % 2 !== 0 ? 'cap-section-alt' : 'cap-section'} fade-in" id="${cat.id}" style="${ci % 2 !== 0 ? 'padding: 80px 0; background: var(--bg-card); border-top: 1px solid var(--border-light); border-bottom: 1px solid var(--border-light);' : 'padding: 80px 0;'}">
        <div class="container">
            <div class="section-header">
                <div style="display: flex; align-items: center; gap: 15px; margin-bottom: 20px;">
                    <div class="cap-cell-icon">${audienceIcons[cat.icon_key] || ''}</div>
                    <h2 class="text-4xl" style="margin: 0; font-family: var(--font-heading); font-weight: 700;">${cat.title}</h2>
                </div>
                <p style="color: var(--text-muted); max-width: 650px;">${cat.desc}</p>
                ${cat.tech_stack && cat.tech_stack.length > 0 ? `
                <div class="solutions-tech-row">
                    ${cat.tech_stack.map(t => `<div class="solutions-tech-pill">${getTechLogo(t)}<span>${t}</span></div>`).join('')}
                </div>` : ''}
            </div>
            <div class="bento-grid" style="margin-top: 40px;">
                ${cat.services.map(s => `
                <a href="${s.href}" class="bento-card fade-in" style="text-decoration: none; display: flex; flex-direction: column;">
                    <div style="flex-grow: 1;">
                        <h3 class="bento-title">${s.name}</h3>
                        <p class="bento-desc">${s.desc}</p>
                    </div>
                    <div style="margin-top: 20px; font-weight: 600; color: var(--accent-color); ">Explore →</div>
                </a>`).join('')}
            </div>
            <div class="solutions-cat-cta-row">
                <a href="${cat.href}" class="btn-secondary solutions-cat-link">Explore ${cat.title} →</a>
            </div>
        </div>
    </section>`).join('')}

    ${data.guarantee ? `
    <section class="solutions-guarantee fade-in">
        <div class="container">
            <h2 class="solutions-guarantee-title">${data.guarantee.title}</h2>
            <div class="solutions-guarantee-grid">
                ${data.guarantee.items.map(g => `
                <div class="solutions-guarantee-card">
                    <div class="solutions-guarantee-icon">${audienceIcons[g.icon_key] || ''}</div>
                    <h3>${g.title}</h3>
                    <p>${g.desc}</p>
                </div>`).join('')}
            </div>
        </div>
    </section>` : ''}

    <section class="solutions-cta fade-in">
        <div class="container solutions-cta-inner">
            <div class="solutions-cta-glow"></div>
            <h2 class="solutions-cta-title">${data.cta.title}</h2>
            <p class="solutions-cta-desc">${data.cta.description}</p>
            <a href="contact.html" class="btn-primary large">${data.cta.button_text}</a>
        </div>
    </section>
    `;
}

function renderIndustries(data) {
    const statsHtml = data.stats ? `
    <section class="service-stats-section fade-in">
        <div class="container service-stats-row">
            ${data.stats.map(s => `<div>
                <h3 class="service-stats-value">${s.value}</h3>
                <p class="service-stats-label">${s.label}</p>
            </div>`).join('')}
        </div>
    </section>` : '';

    const benefitsHtml = data.benefits ? `
    <section class="container fade-in" style="padding: 80px 24px;">
        <div class="section-header center">
            <h4 class="mini-title">WHY TRAI INC</h4>
            <h2>Our Industry Advantage</h2>
        </div>
        <div class="bento-grid" style="grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 24px;">
            ${data.benefits.map(b => `
            <div class="bento-card fade-in">
                <div class="bento-icon">${renderVectorIcon(b.icon)}</div>
                <h3 class="bento-title">${b.title}</h3>
                <p class="bento-desc">${b.description}</p>
            </div>`).join('')}
        </div>
    </section>` : '';

    return `
    <header class="page-header container fade-in" style="padding: 110px 24px 56px; text-align: center; max-width: 900px; margin: 0 auto;">
        <h4 class="mini-title">${data.hero.mini_title}</h4>
        <h1 class="ind-hero-title">${data.hero.title}</h1>
        <p class="ind-hero-desc">${data.hero.description}</p>
    </header>

    ${statsHtml}

    <section class="container" style="padding: 60px 24px;">
        <div class="section-header center fade-in">
            <h4 class="mini-title">VERTICALS</h4>
            <h2>Sectors We Specialize In</h2>
        </div>
        <div class="grid-2" style="gap: 32px;">
            ${data.industries.map(ind => `
            <div id="${ind.id}" class="spec-card fade-in" style="padding: 44px; position: relative; border: 1px solid var(--border-light); background: var(--bg-card); scroll-margin-top: 100px;">
                <div class="ind-card-icon">${renderVectorIcon(ind.icon)}</div>
                <h3 class="ind-card-title">${ind.name}</h3>
                <p class="ind-card-desc">${ind.desc}</p>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 16px;">
                    ${ind.features.map(f => `<div class="ind-feature-item"><span class="ind-feature-check"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="vertical-align:-2px;margin-right:6px;"><polyline points="20 6 9 17 4 12"/></svg></span> ${f}</div>`).join('')}
                </div>
                ${ind.link ? `
                <div style="margin-top: 24px;">
                    <a href="${ind.link}" class="btn-primary" style="padding: 9px 20px;  display: inline-block;">
                        ${ind.link_label || 'Explore Sector Solutions →'}
                    </a>
                </div>` : ''}
            </div>`).join('')}
        </div>
    </section>

    ${benefitsHtml}

    ${renderFaq(data.faq)}

    <section class="services-cta fade-in" style="padding: 100px 24px; text-align: center;">
        <div class="container" style="background: var(--bg-darker); border-radius: 40px; padding: 100px 60px; border: 1px solid var(--bg-light); position: relative; overflow: hidden;">
            <div style="position: absolute; top: -100px; right: -100px; width: 300px; height: 300px; background: var(--brand-gradient); filter: blur(150px); opacity: 0.2; border-radius: 50%;"></div>
            <h2 class="ind-cta-title">${data.cta.title}</h2>
            <p class="ind-cta-desc">${data.cta.description}</p>
            <a href="contact.html" class="btn-primary large">${data.cta.button_text}</a>
        </div>
    </section>
    `;
}

function renderProducts(data) {
    const hero = data.hero || {};
    const stats = data.stats || [];
    const categories = data.categories || ['All Products & Devices'];
    const products = data.products || [];
    const steps = data.integration_steps || [];

    return `
    <section class="cf-hero-wrapper products-hero-wrapper">
        <div class="solutions-hero-mesh" aria-hidden="true"></div>
        <div class="cf-hero-content fade-in">
            <h4 class="mini-title" data-cms-bind="tag">${hero.mini_title || 'HARDWARE + SOFTWARE ECOSYSTEM'}</h4>
            <h1 class="solutions-header-title" data-cms-bind="title">${hero.title || 'Products &amp; Edge Devices'}</h1>
            <p class="solutions-header-desc" data-cms-bind="subtitle">${hero.description || ''}</p>
            <div class="products-hero-actions">
                <a href="${hero.primary_href || 'contact.html?service=products-devices'}" class="btn-primary large">${hero.primary_cta || 'Request Hardware Quote'}</a>
                ${hero.secondary_href ? `<a href="${hero.secondary_href}" class="btn-secondary large">${hero.secondary_cta || 'Explore Remote Monitoring →'}</a>` : ''}
            </div>
        </div>
    </section>

    ${stats.length ? `
    <section class="service-stats-section fade-in">
        <div class="container service-stats-row">
            ${stats.map(s => `
            <div>
                <h3 class="service-stats-value">${s.value}</h3>
                <p class="service-stats-label">${s.label}</p>
            </div>`).join('')}
        </div>
    </section>` : ''}

    <section class="products-catalog-section content-section fade-in">
        <div class="container">
            <div class="products-toolbar">
                <div class="products-filter-row" role="group" aria-label="Filter products and devices by category">
                    ${categories.map((cat, idx) => `
                        <button type="button" class="blog-filter products-filter-btn ${idx === 0 ? 'active' : ''}" data-filter="${cat}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${cat}</button>
                    `).join('')}
                </div>
                <div class="products-count" id="productsResultCount">Showing ${products.length} devices</div>
            </div>

            <div class="products-grid" id="productsGrid">
                ${products.map(p => `
                <article class="product-card fade-in" data-category="${p.category}">
                    <header class="product-card-header">
                        <div class="product-card-top">
                            <span class="product-card-icon">${renderVectorIcon(p.icon)}</span>
                            <div class="product-card-badges">
                                ${p.badge ? `<span class="product-badge">${p.badge}</span>` : ''}
                                ${p.hsn ? `<span class="product-hsn-badge">HSN ${p.hsn}</span>` : ''}
                            </div>
                        </div>
                        <div class="product-sku">${p.sku || ''}</div>
                        <h3 class="product-title">${p.name}</h3>
                    </header>

                    <div class="product-card-body">
                        <p class="product-desc">${p.desc}</p>
                        ${p.business_categories && p.business_categories.length ? `
                        <div class="product-verticals">
                            ${p.business_categories.map(v => `<span class="product-vertical-pill">${v}</span>`).join('')}
                        </div>` : ''}
                        ${p.specs && p.specs.length ? `
                        <ul class="product-specs">
                            ${p.specs.map(spec => `<li>${spec}</li>`).join('')}
                        </ul>` : ''}
                    </div>

                    <footer class="product-card-footer">
                        <div class="product-pricing-row">
                            <div>
                                <span class="product-price-label">Starting at</span>
                                <strong class="product-price">${p.price_label || 'Custom Quote'}</strong>
                                ${p.unit ? `<span class="product-unit">/ ${p.unit}</span>` : ''}
                            </div>
                            ${p.related_service ? `<a href="${p.related_service.href}" class="product-service-link">${p.related_service.label} →</a>` : ''}
                        </div>
                        <a href="contact.html?service=products-devices&product=${encodeURIComponent(p.id)}" class="btn-primary product-cta-btn">Request Quote / Deploy →</a>
                    </footer>
                </article>`).join('')}
            </div>
        </div>
    </section>

    ${steps.length ? `
    <section class="compare-section fade-in content-section">
        <div class="container">
            <div class="section-header center service-section-header">
                <h4 class="mini-title service-mini-title">DEPLOYMENT WORKFLOW</h4>
                <h2 class="service-section-h2">From Hardware Delivery to Live Cloud Telemetry</h2>
            </div>
            <div class="stepper">
                ${steps.map(st => `
                <div class="stepper-step">
                    <h3 class="stepper-title">${st.number}. ${st.title}</h3>
                    <p class="stepper-desc">${st.desc}</p>
                </div>`).join('')}
            </div>
        </div>
    </section>` : ''}

    ${data.faq && data.faq.length ? renderFaq({ subtitle: 'QUESTIONS & ANSWERS', title: 'Products & Deployment FAQs', items: data.faq }) : ''}

    ${data.cta ? `
    <section class="grand-cta fade-in">
        <div class="container">
            <div class="grand-cta-inner">
                <h2>${data.cta.title}</h2>
                <p>${data.cta.description}</p>
                <a href="contact.html?service=products-devices" class="btn-primary service-grand-cta-btn">${data.cta.button_text}</a>
                <a href="remote-monitoring.html" class="btn-secondary service-grand-cta-btn">Explore Remote Monitoring →</a>
            </div>
        </div>
    </section>` : ''}
    `;
}

/* ===== SCROLL ANIMATIONS ===== */

function initAnimations() {
    const observerOptions = { root: null, rootMargin: '0px', threshold: 0.1 };
    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                obs.unobserve(entry.target);
            }
        });
    }, observerOptions);

    document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));
}

function renderClients(data) {
    return `
    <header class="page-header clients-header">
        <h4 class="mini-title fade-in">OUR CLIENTS</h4>
        <h1 class="main-heading fade-in clients-header-title">Trusted by 138+ <em class="hero-cosmos-ai">Businesses</em></h1>
        <p class="fade-in clients-header-desc">From local MSMEs to enterprise operations, we've delivered scalable solutions across 12+ industries.</p>
    </header>

    <section class="clients-stats-section">
        <div class="container">
            <div class="clients-stats-banner fade-in">
                ${data.stats.map(s => `
                <div class="clients-stats-banner-col">
                    <div class="clients-stats-value">${s.value}</div>
                    <div class="clients-stats-label">${s.label}</div>
                </div>`).join('')}
            </div>
        </div>
    </section>

    <!-- ════════ DEEP DIVE CASE STUDIES ════════ -->
    <section class="case-studies-index">
        ${data.case_studies.map((cs, i) => {
            const isReversed = i % 2 !== 0;
            return `
            <div class="content-section fade-in ${isReversed ? 'home-section-shaded' : ''}">
                <div class="container">
                    <div class="case-study-alternating-row ${isReversed ? 'reversed' : ''}">
                        <div class="conversion-left" style="${isReversed ? 'order: 2;' : ''}">
                            <div class="case-study-logo-container">
                                <img src="${cs.image}" alt="${cs.client} logo" loading="lazy" />
                            </div>
                        </div>
                        <div class="conversion-right" style="${isReversed ? 'order: 1;' : ''}">
                            <div class="mini-title mb-3 letter-spacing-wide font-bold uppercase">${cs.tag}</div>
                            <h2 class="text-4xl mb-6">${cs.client}</h2>
                            <p class="text-lg text-muted mb-8 leading-tight">${cs.description}</p>
                            <a href="${cs.link}" class="btn-primary">Read full case study &rarr;</a>
                        </div>
                    </div>
                </div>
            </div>
            `;
        }).join('')}
    </section>


    `;
}

function renderAudiencePage(data) {
    const { hero, feature_pills, services, industries, cta } = data;
    
    // Set custom properties for accent colors on the document root
    if (hero.accent_colors) {
        document.documentElement.style.setProperty('--cf-accent-1', hero.accent_colors.primary);
        document.documentElement.style.setProperty('--cf-accent-2', hero.accent_colors.secondary);
    }

    let complianceHtml = '';
    if (data.compliance && data.compliance.items && data.compliance.items.length > 0) {
        complianceHtml = `
        <section class="container fade-in content-section">
            <div class="section-header">
                <h4 class="mini-title">${data.compliance.subtitle}</h4>
                <h2>${data.compliance.title}</h2>
            </div>
            <div class="bento-grid">
                ${data.compliance.items.map(item => `
                    <div class="bento-card fade-in">
                        <h3>${item.title}</h3>
                        <p>${item.desc}</p>
                    </div>
                `).join('')}
            </div>
        </section>
        `;
    }

    let enterpriseCtaHtml = '';
    if (data.enterprise_cta) {
        const ec = data.enterprise_cta;
        enterpriseCtaHtml = `
        <section class="container fade-in content-section">
            <div class="biz-cta">
                <div class="biz-cta-glow"></div>
                <h2>${ec.title}</h2>
                <p>${ec.description}</p>
                <div class="hero-cta-row">
                    <a href="mailto:${ec.email}?subject=${encodeURIComponent(ec.subject)}" class="btn-primary large"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-2px;margin-right:8px;"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>${ec.email}</a>
                </div>
                ${ec.process ? `
                <div class="enterprise-process-grid">
                    ${ec.process.map((step, i) => `
                        <div class="enterprise-process-step">
                            <div class="enterprise-process-step-label">Step ${i + 1}</div>
                            <div class="enterprise-process-step-text">${step}</div>
                        </div>
                    `).join('')}
                </div>
                ` : ''}
            </div>
        </section>
        `;
    }

    let industriesHtml = '';
    if (industries && industries.length > 0) {
        industriesHtml = `
        <section class="container fade-in content-section">
            <div class="section-header">
                <h4 class="mini-title">INDUSTRIES</h4>
                <h2>Where we excel</h2>
            </div>
            <div class="bento-grid">
                ${industries.map(ind => `
                    <div class="bento-card fade-in">
                        <div class="bento-icon">${renderVectorIcon(ind.icon)}</div>
                        <h3>${ind.title}</h3>
                        <p>${ind.desc}</p>
                        <div class="audience-industry-features">
                            ${ind.features ? ind.features.map(f => `<div><span class="audience-feature-check"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="vertical-align:-2px;margin-right:6px;"><polyline points="20 6 9 17 4 12"/></svg></span>${f}</div>`).join('') : ''}
                        </div>
                    </div>
                `).join('')}
            </div>
        </section>
        `;
    }

    let proofHtml = '';
    if (data.proof && data.proof.studies && data.proof.studies.length > 0) {
        proofHtml = `
        <section class="content-section fade-in home-section-shaded home-section-bordered-top">
            <div class="container">
                <div class="section-header center">
                    <h4 class="mini-title">${data.proof.subtitle}</h4>
                    <h2>${data.proof.title}</h2>
                </div>
                <div class="grid-3 home-grid-spaced">
                    ${data.proof.studies.map(s => `
                    <div class="spec-card fade-in home-accent-card" style="--card-accent: ${s.color};">
                        <p class="home-accent-eyebrow">${s.client}</p>
                        <h3 class="home-card-title">${s.title}</h3>
                        <p class="home-card-body">${s.impact}</p>
                        <div class="home-tag-row">
                            ${s.tags.map(t => `<span class="home-tag">${t}</span>`).join('')}
                        </div>
                    </div>`).join('')}
                </div>
            </div>
        </section>
        `;
    }

    let incubationWizardHtml = '';
    if (data.incubation_wizard && data.incubation_wizard.enabled) {
        incubationWizardHtml = `
        <!-- INCUBATION WIZARD -->
        <section class="container fade-in content-section" id="incubation-wizard">
            <div class="biz-cta" style="text-align: left; background: var(--bg-card); border: 1px solid var(--border-light); padding: 36px 32px; border-radius: 20px; box-shadow: var(--shadow-md);">
                <div class="section-header" style="text-align: left; margin-bottom: 24px;">
                    <div class="msme-badge" style="display:inline-block; margin-bottom: 8px;">COHORT 2026 • ADMISSIONS OPEN</div>
                    <h2 style="font-size: 28px; font-weight: 800; margin-bottom: 8px;">Check Incubation & MVP Eligibility</h2>
                    <p style="color: var(--text-muted); font-size: 15px; margin: 0;">Select your startup stage and technical requirements to calculate your sprint timeline, pod composition, and apply for the cohort.</p>
                </div>
                
                <div class="incubation-wizard-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 24px;">
                    <!-- Left Controls -->
                    <div class="wizard-controls">
                        <div style="margin-bottom: 16px;">
                            <label style="display: block; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: var(--accent-color); margin-bottom: 8px;">1. Current Startup Stage</label>
                            <div class="wizard-options" data-wizard-group="stage" style="display: flex; flex-wrap: wrap; gap: 8px;">
                                <button type="button" class="wizard-opt active" data-stage="idea" data-weeks="4 Weeks" data-pod="1 Lead Architect + 1 Fullstack Engineer" data-tier="0-to-1 MVP Launchpad" style="padding: 8px 14px; font-size: 13px; border-radius: 8px; border: 1px solid var(--border-light); background: var(--bg-card); color: var(--text-main); cursor: pointer; font-weight: 500;">💡 Concept / Wireframe</button>
                                <button type="button" class="wizard-opt" data-stage="prototype" data-weeks="3 Weeks" data-pod="1 Senior Fullstack + 1 Mobile Lead" data-tier="Rapid MVP Acceleration" style="padding: 8px 14px; font-size: 13px; border-radius: 8px; border: 1px solid var(--border-light); background: var(--bg-card); color: var(--text-main); cursor: pointer; font-weight: 500;">⚡ Working Prototype</button>
                                <button type="button" class="wizard-opt" data-stage="funded" data-weeks="4–6 Weeks" data-pod="Dedicated 3-Person Senior Pod" data-tier="Seed Scale & Architecture" style="padding: 8px 14px; font-size: 13px; border-radius: 8px; border: 1px solid var(--border-light); background: var(--bg-card); color: var(--text-main); cursor: pointer; font-weight: 500;">🚀 Seed / Pre-Series A</button>
                            </div>
                        </div>

                        <div style="margin-bottom: 16px;">
                            <label style="display: block; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: var(--accent-color); margin-bottom: 8px;">2. Partnership Model Preference</label>
                            <div class="wizard-options" data-wizard-group="model" style="display: flex; flex-wrap: wrap; gap: 8px;">
                                <button type="button" class="wizard-opt active" data-model="cash" data-model-label="Milestone Sprints (100% IP Ownership, 0% Equity)" style="padding: 8px 14px; font-size: 13px; border-radius: 8px; border: 1px solid var(--border-light); background: var(--bg-card); color: var(--text-main); cursor: pointer; font-weight: 500;">💰 Milestone Sprints (No Equity)</button>
                                <button type="button" class="wizard-opt" data-model="hybrid" data-model-label="Selective Co-Building (Subsidized Cash + 2-5% Equity)" style="padding: 8px 14px; font-size: 13px; border-radius: 8px; border: 1px solid var(--border-light); background: var(--bg-card); color: var(--text-main); cursor: pointer; font-weight: 500;">🤝 Tech-for-Equity / Co-Builder</button>
                            </div>
                        </div>

                        <div>
                            <label style="display: block; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: var(--accent-color); margin-bottom: 8px;">3. Primary Tech Architecture</label>
                            <div class="wizard-options" data-wizard-group="tech" style="display: flex; flex-wrap: wrap; gap: 8px;">
                                <button type="button" class="wizard-opt active" data-tech="mobile" style="padding: 8px 14px; font-size: 13px; border-radius: 8px; border: 1px solid var(--border-light); background: var(--bg-card); color: var(--text-main); cursor: pointer; font-weight: 500;">📱 Flutter Mobile App (iOS & Android)</button>
                                <button type="button" class="wizard-opt" data-tech="ai" style="padding: 8px 14px; font-size: 13px; border-radius: 8px; border: 1px solid var(--border-light); background: var(--bg-card); color: var(--text-main); cursor: pointer; font-weight: 500;">🤖 Autonomous AI Agents / LLM App</button>
                                <button type="button" class="wizard-opt" data-tech="saas" style="padding: 8px 14px; font-size: 13px; border-radius: 8px; border: 1px solid var(--border-light); background: var(--bg-card); color: var(--text-main); cursor: pointer; font-weight: 500;">🌐 Next.js SaaS Web Platform</button>
                            </div>
                        </div>
                    </div>

                    <!-- Right Output Card -->
                    <div class="wizard-summary-card" style="background: var(--bg-body); border: 1px solid var(--border-light); border-radius: 16px; padding: 24px; display: flex; flex-direction: column; justify-content: space-between;">
                        <div>
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; border-bottom: 1px solid var(--border-light); padding-bottom: 12px;">
                                <span style="font-size: 12px; font-weight: 700; text-transform: uppercase; color: var(--accent-color);">Recommended Cohort Track</span>
                                <span id="wizard-badge" style="font-size: 11px; background: rgba(217, 20, 20, 0.1); color: var(--accent-color); padding: 4px 8px; border-radius: 6px; font-weight: 600;">Fast-Track</span>
                            </div>
                            <h3 id="wizard-program-title" style="font-size: 20px; font-weight: 800; margin-bottom: 8px; color: var(--text-main);">0-to-1 MVP Launchpad</h3>
                            <p id="wizard-program-desc" style="font-size: 13px; color: var(--text-muted); margin-bottom: 16px; line-height: 1.5;">Venture-ready fullstack deployment in 4 weekly milestone sprints with 100% IP ownership.</p>
                            
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px;">
                                <div style="background: var(--bg-card); padding: 10px 12px; border-radius: 8px; border: 1px solid var(--border-light);">
                                    <div style="font-size: 11px; color: var(--text-muted);">Launch Timeline</div>
                                    <div id="wizard-weeks" style="font-size: 15px; font-weight: 700; color: var(--text-main);">4 Weeks</div>
                                </div>
                                <div style="background: var(--bg-card); padding: 10px 12px; border-radius: 8px; border: 1px solid var(--border-light);">
                                    <div style="font-size: 11px; color: var(--text-muted);">Assigned Pod</div>
                                    <div id="wizard-pod" style="font-size: 12px; font-weight: 700; color: var(--text-main);">1 Lead + 1 Fullstack</div>
                                </div>
                            </div>
                            
                            <div style="font-size: 12px; color: var(--text-muted); margin-bottom: 8px;">
                                <span style="color: #10b981; font-weight: 700;">✔</span> <span id="wizard-model-text">Milestone Sprints (100% IP Ownership, 0% Equity)</span>
                            </div>
                            <div style="font-size: 12px; color: var(--text-muted); margin-bottom: 16px;">
                                <span style="color: #10b981; font-weight: 700;">✔</span> Investor Pitch Technical Due Diligence Included
                            </div>
                        </div>

                        <a id="wizard-cta" href="contact.html?track=0-to-1%20MVP%20Launchpad&stage=idea&model=cash&tech=mobile" class="btn-primary" style="text-align: center; justify-content: center; width: 100%; padding: 12px 20px; font-size: 14px; font-weight: 700; border-radius: 8px;">Apply for This Cohort →</a>
                    </div>
                </div>
            </div>
        </section>
        `;
    }

    return `
        <!-- HERO -->
        <section class="msme-hero">
            <div class="msme-hero-inner">
                <div>
                    <div class="msme-badge" data-cms-bind="tag">${hero.page_label}</div>
                    <h1 data-cms-bind="title">${hero.title}</h1>
                    <p class="msme-hero-sub" data-cms-bind="subtitle">${hero.subtitle}</p>
                    <div class="hero-cta-row">
                        <a href="contact.html" class="btn-primary large">${hero.cta_text || 'Get in Touch'}</a>
                    </div>
                    <div class="hero-trust">
                        <div class="hero-trust-avatars">
                            ${renderTrustAvatars(hero.trust.avatars)}
                        </div>
                        <span>Trusted by <strong class="trust-count">${hero.trust.count}</strong></span>
                    </div>
                </div>
                <div class="hero-mockup">
                    <div class="mockup-main">
                        <div class="mockup-bar"><span></span><span></span><span></span></div>
                        <div class="mockup-metrics">
                            ${hero.mockup.metrics.map(m => `
                                <div class="mockup-metric">
                                    <div class="mockup-metric-label">${m.label}</div>
                                    <div class="mockup-metric-value ${m.color || ''}">${m.value}</div>
                                </div>
                            `).join('')}
                        </div>
                        <div class="mockup-chart"></div>
                    </div>
                    ${hero.mockup.cards.map((c, i) => `
                        <div class="float-card float-card-${i+1}">
                            <div class="fc-icon">${renderVectorIcon(c.icon)}</div>
                            <div class="fc-label">${c.label}</div>
                            <div class="fc-value ${c.active ? 'fc-value-active' : ''}">${c.value}</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        </section>

        <!-- FEATURE PILLS -->
        <section class="container fade-in section-pills">
            <div class="feature-pills">
                ${feature_pills.map(pill => `<div class="feature-pill">${pill}</div>`).join('')}
            </div>
        </section>

        ${incubationWizardHtml}

        <!-- PROOF -->
        ${proofHtml}

        <!-- SERVICES -->
        <section class="container fade-in content-section">
            <div class="section-header">
                <h4 class="mini-title">${services.subtitle}</h4>
                <h2>${services.title}</h2>
            </div>
            <div class="bento-grid">
                ${services.items.map((item, index) => `
                    <div class="bento-card ${index === 0 || index === 3 ? 'wide' : ''} fade-in">
                        <div class="bento-icon">${renderVectorIcon(item.icon)}</div>
                        <h3>${item.title}</h3>
                        <p>${item.desc}</p>
                    </div>
                `).join('')}
            </div>
        </section>

        <!-- INDUSTRIES -->
        ${industriesHtml}

        <!-- COMPLIANCE -->
        ${complianceHtml}

        <!-- ENTERPRISE CTA -->
        ${enterpriseCtaHtml}

        <!-- CTA -->
        <section class="container fade-in biz-cta-section">
            <div class="biz-cta">
                <div class="biz-cta-glow"></div>
                <h2>${cta.title}</h2>
                <p>${cta.description}</p>
                <div class="hero-cta-row">
                    <a href="contact.html" class="btn-primary large">${cta.button_text}</a>
                    <a href="contact.html" class="btn-secondary large">✉️ Send a Message</a>
                </div>
            </div>
        </section>
    `;
}

function renderD2C(data) {
    return `
        <!-- HERO -->
        <section class="msme-hero">
            <div class="msme-hero-inner">
                <div class="fade-in">
                    <div class="msme-badge">${(data.hero.badge || 'ONDC CONNECTED • BHARAT D2C ACCELERATOR').replace(/^[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]\s*/u, '')}</div>
                    <h1>${data.hero.title}</h1>
                    <p class="msme-hero-sub">${data.hero.desc || data.hero.subtitle || ''}</p>
                    
                    ${data.hero.highlights ? `
                    <div class="d2c-hero-highlights">
                        ${data.hero.highlights.map(h => `
                            <div class="d2c-hero-highlight-item">
                                <span class="d2c-highlight-icon">${renderVectorIcon(h.icon)}</span>
                                <span class="d2c-highlight-text">${h.text}</span>
                            </div>
                        `).join('')}
                    </div>
                    ` : ''}

                    <div class="hero-cta-row">
                        <a href="${data.hero.cta.primary.url}" ${data.hero.cta.primary.url.startsWith('http') ? 'target="_blank"' : ''} class="btn-primary large">${data.hero.cta.primary.text}</a>
                        <a href="${data.hero.cta.secondary.url}" ${data.hero.cta.secondary.url.startsWith('http') ? 'target="_blank"' : ''} class="btn-secondary large">${data.hero.cta.secondary.text}</a>
                    </div>
                    <div class="hero-trust">
                        <div class="hero-trust-avatars">
                            ${renderTrustAvatars(null)}
                        </div>
                        <span>Trusted by <strong class="trust-count">${data.hero.trust.count}</strong> across India</span>
                    </div>
                </div>

                <!-- Hero Visual — Interactive E-Commerce & ONDC Live Hub Mockup -->
                <div class="hero-mockup fade-in">
                    <div class="mockup-main d2c-hub-card">
                        <div class="mockup-bar">
                            <div class="mockup-dots"><span></span><span></span><span></span></div>
                            <div class="mockup-url-pill"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-1px;margin-right:4px;"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg> store.yourbrand.in <span class="badge-live-pulse"><span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:#10B981;margin-right:4px;"></span>LIVE &amp; ONDC SYNCED</span></div>
                        </div>
                        
                        <!-- Top Storefront Header Card -->
                        <div class="d2c-mockup-storefront">
                            <div class="d2c-mockup-store-info">
                                <div class="d2c-mockup-avatar"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4" y="3" width="16" height="18"/><line x1="8" y1="8" x2="8" y2="8.01"/><line x1="12" y1="8" x2="12" y2="8.01"/><line x1="16" y1="8" x2="16" y2="8.01"/><line x1="8" y1="12" x2="8" y2="12.01"/><line x1="12" y1="12" x2="12" y2="12.01"/><line x1="16" y1="12" x2="16" y2="12.01"/><line x1="9" y1="21" x2="9" y2="16"/><line x1="15" y1="21" x2="15" y2="16"/></svg></div>
                                <div>
                                    <div class="d2c-mockup-store-title">Bharat D2C Storefront</div>
                                    <div class="d2c-mockup-store-meta">Pan-India Delivery • 1-Click UPI • ONDC Node</div>
                                </div>
                            </div>
                            <div class="d2c-mockup-badge-fast"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-1px;margin-right:4px;"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>0.8s PWA Speed</div>
                        </div>

                        <!-- 4-Stat Metric Grid -->
                        <div class="d2c-stats-grid">
                            <div class="d2c-stat-box">
                                <div class="d2c-stat-label">Monthly GMV</div>
                                <div class="d2c-stat-val green">₹18.4L <span class="d2c-stat-up">↑44%</span></div>
                            </div>
                            <div class="d2c-stat-box">
                                <div class="d2c-stat-label">Orders Processed</div>
                                <div class="d2c-stat-val">1,420 <span class="d2c-stat-sub">Units</span></div>
                            </div>
                            <div class="d2c-stat-box">
                                <div class="d2c-stat-label">Commission Paid</div>
                                <div class="d2c-stat-val gold">₹0 <span class="d2c-stat-sub">100% Margin</span></div>
                            </div>
                            <div class="d2c-stat-box">
                                <div class="d2c-stat-label">Avg Dispatch SLA</div>
                                <div class="d2c-stat-val green">&lt; 4 Hours</div>
                            </div>
                        </div>

                        <!-- Real-time Live Activity Feed -->
                        <div class="d2c-live-feed">
                            <div class="d2c-feed-title">
                                <span class="d2c-pulse-dot"></span> Live Channel Stream
                            </div>
                            <div class="d2c-feed-item">
                                <span class="d2c-feed-tag ondc">ONDC</span>
                                <span class="d2c-feed-msg">New Order #9842 (₹2,499) via Paytm Buyer App • Bangalore</span>
                            </div>
                            <div class="d2c-feed-item">
                                <span class="d2c-feed-tag ship">LOGISTICS</span>
                                <span class="d2c-feed-msg">Delhivery pickup auto-scheduled • Live tracking on WhatsApp</span>
                            </div>
                            <div class="d2c-feed-item">
                                <span class="d2c-feed-tag wa">AI BOT</span>
                                <span class="d2c-feed-msg">Trai WhatsApp Agent recovered ₹3,850 abandoned cart in Pune</span>
                            </div>
                        </div>
                    </div>

                    <!-- Floating Accent Badges -->
                    <div class="float-card float-card-1 d2c-float-card">
                        <div class="fc-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z"/></svg></div>
                        <div class="fc-label">Buyer Discovery</div>
                        <div class="fc-value fc-value-active">10Cr+ on ONDC</div>
                    </div>
                    <div class="float-card float-card-2 d2c-float-card">
                        <div class="fc-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></div>
                        <div class="fc-label">Multi-Courier Reach</div>
                        <div class="fc-value">28,000+ Pin Codes</div>
                    </div>
                </div>
            </div>
        </section>

        <!-- METRICS RIBBON -->
        ${data.metrics_ribbon ? `
        <section class="container fade-in" style="margin-top: -30px; margin-bottom: 50px; position: relative; z-index: 10;">
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; background: var(--bg-card); padding: 28px; border-radius: 20px; border: 1px solid var(--border-light); box-shadow: var(--shadow-md);">
                ${data.metrics_ribbon.map(m => `
                    <div style="text-align: center;">
                        <div style="font-family: var(--font-heading); font-size: var(--text-xl); font-weight: 800; color: var(--accent-color);">${m.val}</div>
                        <div style="color: var(--text-muted); font-weight: 600; margin-top: 4px;">${m.label}</div>
                    </div>
                `).join('')}
            </div>
        </section>
        ` : ''}

        <!-- FEATURE PILLS -->
        <section class="container fade-in msme-section-tight-top">
            <h2 class="msme-section-heading">Everything You Need to Scale D2C</h2>
            <div class="feature-pills">
                ${data.feature_pills.map(pill => `<div class="feature-pill">${pill}</div>`).join('')}
            </div>
        </section>

        <!-- BENTO SERVICE GRID -->
        <section class="container fade-in msme-section-loose-top">
            <div class="section-header">
                <h4 class="mini-title">${data.services.subtitle}</h4>
                <h2>${data.services.title}</h2>
            </div>
            <div class="bento-grid">
                ${data.services.items.map((item, idx) => `
                    <div class="bento-card ${idx === 0 || idx === 3 ? 'wide' : ''} fade-in">
                        <div class="bento-icon">${renderVectorIcon(item.icon)}</div>
                        <h3>${item.title}</h3>
                        <p>${item.desc}</p>
                    </div>
                `).join('')}
            </div>
        </section>

        <!-- MULTI-CATEGORY D2C STRIP -->
        ${data.categories_strip ? `
        <section class="container fade-in msme-section-loose-top">
            <div class="section-header center">
                <h4 class="mini-title">${data.categories_strip.subtitle}</h4>
                <h2 class="text-4xl mt-2">${data.categories_strip.title}</h2>
            </div>
            <div class="d2c-categories-grid">
                ${data.categories_strip.items.map((cat, idx) => `
                    <div class="d2c-category-card fade-in">
                        <div class="d2c-category-media">
                            <img src="${cat.image}" alt="${cat.title}" loading="lazy" />
                            ${cat.tag ? `<span class="d2c-category-tag">${cat.tag}</span>` : ''}
                        </div>
                        <div class="d2c-category-body">
                            <h3>${cat.title}</h3>
                            <p>${cat.desc}</p>
                        </div>
                    </div>
                `).join('')}
            </div>
        </section>
        ` : ''}

        <!-- TRENDING CATEGORIES (HOT PICKS ACROSS EVERY CATEGORY) -->
        ${data.trending_categories ? `
        <section class="container fade-in msme-section-loose-top">
            <div class="section-header center">
                <h4 class="mini-title" style="color: #ec4899;">${data.trending_categories.subtitle}</h4>
                <h2 class="text-4xl mt-2">${data.trending_categories.title}</h2>
                <p style="max-width: 680px; margin: 12px auto 0; color: var(--text-muted);">${data.trending_categories.desc}</p>
            </div>
            <div class="d2c-trending-grid">
                ${data.trending_categories.items.map(item => `
                    <div class="d2c-trending-item">
                        <div class="d2c-trending-circle">
                            <img src="${item.image}" alt="${item.title}" loading="lazy" />
                        </div>
                        <span class="d2c-trending-label">${item.title}</span>
                    </div>
                `).join('')}
            </div>
        </section>
        ` : ''}

        <!-- ALL CATEGORIES MATRIX DIRECTORY -->
        ${data.category_matrix ? `
        <section class="container fade-in msme-section-loose-top">
            <div class="section-header center">
                <h4 class="mini-title" style="color: var(--accent-color);">${data.category_matrix.subtitle}</h4>
                <h2 class="text-4xl mt-2">${data.category_matrix.title}</h2>
                <p style="max-width: 680px; margin: 12px auto 0; color: var(--text-muted);">${data.category_matrix.desc}</p>
            </div>
            <div class="d2c-category-matrix-grid">
                ${data.category_matrix.categories.map(cat => `
                    <div class="d2c-matrix-card">
                        <div class="d2c-matrix-header">
                            <div class="d2c-matrix-icon">
                                <img src="${cat.icon}" alt="${cat.name}" loading="lazy" />
                            </div>
                            <div class="d2c-matrix-title">${cat.name}</div>
                        </div>
                        <ul class="d2c-matrix-list">
                            ${cat.items.map(sub => `
                                <li class="d2c-matrix-item">${sub}</li>
                            `).join('')}
                        </ul>
                    </div>
                `).join('')}
            </div>
        </section>
        ` : ''}

        <!-- IMAGE SHOWCASE (SELLER PLATFORM IN ACTION) -->
        ${data.image_showcase ? `
        <section class="container fade-in msme-section-loose-top">
            <div class="d2c-video-section">
                <div class="d2c-video-inner">
                    <div class="d2c-video-player-box">
                        <img src="${data.image_showcase.image}" alt="${data.image_showcase.image_alt || ''}" loading="lazy" class="d2c-showcase-hero-img" />
                    </div>
                    <div class="d2c-video-content">
                        <h4 class="mini-title">${data.image_showcase.subtitle}</h4>
                        <h2 class="text-3xl mt-2 mb-3">${data.image_showcase.title}</h2>
                        <p style="color: var(--text-muted); line-height: 1.7; ">${data.image_showcase.desc}</p>
                        
                        <div class="d2c-video-stats-grid">
                            ${data.image_showcase.stats.map(s => `
                                <div class="d2c-video-stat-item">
                                    <div class="d2c-video-stat-val">${s.val}</div>
                                    <div class="d2c-video-stat-lbl">${s.label}</div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
            </div>
        </section>
        ` : ''}

        <!-- PLATFORM SHOWCASE (D2C & ONDC COMMERCE ENGINE) -->
        ${data.showcase ? `
        <section id="showcase" class="container fade-in msme-section-loose-top">
            <div class="section-header center">
                <h4 class="mini-title">${data.showcase.subtitle}</h4>
                <h2 class="text-4xl mt-2">${data.showcase.title}</h2>
                <p style="max-width: 680px; margin: 12px auto 0; color: var(--text-muted);">${data.showcase.desc}</p>
            </div>
            <div class="d2c-showcase-grid">
                ${data.showcase.items.map((item, idx) => `
                    <div class="d2c-showcase-card fade-in">
                        <div class="d2c-showcase-media">
                            <img src="${item.image}" alt="${item.title}" loading="lazy" />
                            ${item.tag ? `<span class="d2c-showcase-tag">${item.tag}</span>` : ''}
                        </div>
                        <div class="d2c-showcase-body">
                            <h3>${item.title}</h3>
                            <p>${item.desc}</p>
                        </div>
                    </div>
                `).join('')}
            </div>
        </section>
        ` : ''}

        <!-- REGIONAL & STATE-WISE HERITAGE SHOWCASE -->
        ${data.heritage_showcase ? `
        <section class="container fade-in msme-section-loose-top">
            <div class="section-header center">
                <h4 class="mini-title" style="color: #ec4899;">${data.heritage_showcase.subtitle}</h4>
                <h2 class="text-4xl mt-2">${data.heritage_showcase.title}</h2>
                <p style="max-width: 680px; margin: 12px auto 0; color: var(--text-muted);">${data.heritage_showcase.desc}</p>
            </div>
            <div class="d2c-heritage-grid">
                ${data.heritage_showcase.items.map(item => `
                    <div class="d2c-heritage-card">
                        <img src="${item.image}" alt="${item.title}" loading="lazy" class="d2c-heritage-img" />
                    </div>
                `).join('')}
            </div>
        </section>
        ` : ''}

        <!-- OLD WAY vs TRAI WAY -->
        <section class="compare-section fade-in">
            <div class="container">
                <div class="section-header center">
                    <h4 class="mini-title">${data.comparison.subtitle}</h4>
                    <h2>${data.comparison.title}</h2>
                </div>
                <div class="compare-grid">
                    <div class="compare-col compare-old">
                        <h3>${data.comparison.old_way.title}</h3>
                        ${data.comparison.old_way.items.map(i => `<div class="compare-item"><span class="ci-icon">❌</span> ${i}</div>`).join('')}
                    </div>
                    <div class="compare-vs"><span>VS</span></div>
                    <div class="compare-col compare-new">
                        <h3>${data.comparison.new_way.title}</h3>
                        ${data.comparison.new_way.items.map(i => `<div class="compare-item"><span class="ci-icon">✅</span> ${i}</div>`).join('')}
                    </div>
                </div>
            </div>
        </section>

        <!-- PRICING PACKAGES -->
        ${data.pricing ? `
        <section class="container fade-in msme-section-loose-top">
            <div class="section-header center">
                <h4 class="mini-title">${data.pricing.subtitle}</h4>
                <h2 class="text-4xl mt-2">${data.pricing.title}</h2>
            </div>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 24px; margin-top: 48px;">
                ${data.pricing.packages.map(pkg => `
                    <div class="spec-card fade-in" style="padding: 36px 30px; border-radius: 20px; display: flex; flex-direction: column; justify-content: space-between; position: relative; ${pkg.popular ? 'border: 2px solid var(--accent-color); box-shadow: var(--shadow-lg);' : ''}">
                        ${pkg.popular ? `<span style="position: absolute; top: -12px; right: 24px; background: var(--accent-color); color: #fff;  font-weight: 800; padding: 4px 12px; border-radius: 20px; letter-spacing: 0.05em; text-transform: uppercase;">MOST POPULAR</span>` : ''}
                        <div>
                            <h3 style=" font-weight: 700; margin-bottom: 8px; color: var(--text-main);">${pkg.name}</h3>
                            <div style="display: flex; align-items: baseline; gap: 8px; margin-bottom: 16px;">
                                <span style="font-family: var(--font-heading); font-size: var(--text-xl); font-weight: 700; color: var(--accent-color);">${pkg.price}</span>
                                <span style="font-size: var(--text-xs); color: var(--text-muted);">${pkg.period}</span>
                            </div>
                            <p style=" color: var(--text-muted); line-height: 1.6; margin-bottom: 24px;">${pkg.desc}</p>
                            <div style="border-top: 1px solid var(--border-light); padding-top: 20px; margin-bottom: 28px;">
                                ${pkg.features.map(f => `
                                    <div style="display: flex; align-items: flex-start; gap: 10px;  color: var(--text-main); margin-bottom: 12px;">
                                        <span style="color: var(--accent-color); font-weight: bold;">✔</span>
                                        <span>${f}</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                        <a href="https://wa.me/917905495478?text=${encodeURIComponent(`Hi Trai Inc, I am interested in the ${pkg.name} (${pkg.price}) for my retail business.`)}" target="_blank" class="${pkg.popular ? 'btn-primary' : 'btn-secondary'} large" style="text-align: center; justify-content: center; width: 100%;">
                            Get Started with ${pkg.name.split(' ')[1] || 'Package'} &rarr;
                        </a>
                    </div>
                `).join('')}
            </div>
        </section>
        ` : ''}

        <!-- INLINE COST ESTIMATOR -->
        <section id="estimator" class="estimator-section fade-in">
            <div class="container">
                <div class="estimator-card">
                    <div class="estimator-left">
                        <h4 class="mini-title">${data.estimator.subtitle}</h4>
                        <h2>${data.estimator.title}</h2>
                        <p>${data.estimator.desc}</p>
                        <div class="msme-estimator-bullets">
                            ${data.estimator.bullets.map(b => `
                                <div class="msme-estimator-bullet">
                                    <span class="msme-estimator-check">✔</span> ${b}
                                </div>
                            `).join('')}
                        </div>
                    </div>
                    <div>
                        <form id="estimatorForm" class="estimator-form" action="/api/contact" method="POST">
                            <!-- Honeypot field (hidden from legitimate users, filled by bots) -->
                            <input type="text" name="website_url" style="display:none" tabindex="-1" autocomplete="off">
                            <label>What do you need built?</label>
                            <select id="calcType" name="service_type" required>
                                ${data.estimator.options.map(opt => `<option value="${opt.value}">${opt.label}</option>`).join('')}
                            </select>

                            <label>Do you need user logins?</label>
                            <select id="calcLogin" name="needs_login" required>
                                <option value="no">No</option>
                                <option value="yes">Yes (+₹20K)</option>
                            </select>

                            <label>Your Name</label>
                            <input type="text" name="name" required placeholder="Your name">

                            <label>WhatsApp Number</label>
                            <input type="tel" name="phone" required placeholder="+91 XXXXX XXXXX">

                            <button type="button" class="btn-primary large msme-btn-block" onclick="calculateEstimate()">Calculate Estimate</button>
                        </form>

                        <div id="estimateResult" class="estimator-result">
                            <h3 id="estimatePrice">₹0</h3>
                            <p>Estimated starting cost. We'll WhatsApp you a detailed quote!</p>
                            <button type="submit" form="estimatorForm" class="btn-primary msme-btn-spaced">📩 Send Me the Quote</button>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- GRAND CTA -->
        <section class="grand-cta fade-in">
            <div class="container">
                <div class="grand-cta-inner">
                    <h2>Ready to Scale Your Offline Store to Pan-India D2C?</h2>
                    <p>Schedule a free technical & growth consultation with our e-commerce engineering team.</p>
                    <a href="https://wa.me/917905495478?text=${encodeURIComponent('Hi Trai Inc, I want to transform my retail store into a pan-India D2C brand.')}" target="_blank" class="btn-primary large">Book Free D2C Consultation &rarr;</a>
                </div>
            </div>
        </section>
    `;
}

const renderMSME = renderD2C;

const deviconMap = {
    'flutter': 'flutter/flutter-original.svg',
    'react native': 'react/react-original.svg',
    'react': 'react/react-original.svg',
    'next.js': 'nextjs/nextjs-original.svg',
    'node.js': 'nodejs/nodejs-original.svg',
    'typescript': 'typescript/typescript-original.svg',
    'javascript': 'javascript/javascript-original.svg',
    'python': 'python/python-original.svg',
    'dart': 'dart/dart-original.svg',
    'swift': 'swift/swift-original.svg',
    'swiftui': 'swift/swift-original.svg',
    'kotlin': 'kotlin/kotlin-original.svg',
    'java': 'java/java-original.svg',
    'go': 'go/go-original.svg',
    'rust': 'rust/rust-original.svg',
    'xcode': 'xcode/xcode-original.svg',
    'jetpack compose': 'android/android-original.svg',
    'android studio': 'androidstudio/androidstudio-original.svg',
    'firebase': 'firebase/firebase-plain.svg',
    'postgresql': 'postgresql/postgresql-original.svg',
    'mongodb': 'mongodb/mongodb-original.svg',
    'mysql': 'mysql/mysql-original.svg',
    'redis': 'redis/redis-original.svg',
    'aws': 'amazonwebservices/amazonwebservices-original-wordmark.svg',
    'google cloud': 'googlecloud/googlecloud-original.svg',
    'azure': 'azure/azure-original.svg',
    'docker': 'docker/docker-original.svg',
    'kubernetes': 'kubernetes/kubernetes-plain.svg',
    'terraform': 'terraform/terraform-original.svg',
    'github actions': 'github/github-original.svg',
    'git': 'git/git-original.svg',
    'jenkins': 'jenkins/jenkins-original.svg',
    'fastapi': 'fastapi/fastapi-original.svg',
    'django': 'django/django-plain.svg',
    'graphql': 'graphql/graphql-plain.svg',
    'pytorch': 'pytorch/pytorch-original.svg',
    'tensorflow': 'tensorflow/tensorflow-original.svg',
    'figma': 'figma/figma-original.svg',
    'wordpress': 'wordpress/wordpress-plain.svg',
    'woocommerce': 'woocommerce/woocommerce-original.svg',
    'electron': 'electron/electron-original.svg',
    'dotnet': 'dotnetcore/dotnetcore-original.svg',
    '.net': 'dotnetcore/dotnetcore-original.svg',
    'android': 'android/android-original.svg',
    'apple': 'apple/apple-original.svg',
    'linux': 'linux/linux-original.svg',
    'nginx': 'nginx/nginx-original.svg',
    'prometheus': 'prometheus/prometheus-original.svg',
    'grafana': 'grafana/grafana-original.svg',
    'salesforce': 'salesforce/salesforce-original.svg',
    'aftereffects': 'aftereffects/aftereffects-original.svg',
    'illustrator': 'illustrator/illustrator-plain.svg',
    'photoshop': 'photoshop/photoshop-plain.svg',
    'blender': 'blender/blender-original.svg'
};

const simpleIconMap = {
    'langchain': 'langchain',
    'openai': 'openai',
    'snowflake': 'snowflake',
    'apache spark': 'apachespark',
    'power bi': 'powerbi',
    'google ads': 'googleads',
    'meta ads': 'meta',
    'hubspot': 'hubspot',
    'mailchimp': 'mailchimp',
    'semrush': 'semrush',
    'canva': 'canva',
    'twilio': 'twilio',
    'whatsapp api': 'whatsapp',
    'whatsapp': 'whatsapp',
    'lottie': 'lottiefiles',
    'stripe': 'stripe',
    'razorpay': 'razorpay',
    'google analytics': 'googleanalytics',
    'tableau': 'tableau',
    'datadog': 'datadog',
    'elastic': 'elastic',
    'vercel': 'vercel',
    'cloudflare': 'cloudflare',
    'supabase': 'supabase',
    'notion': 'notion',
    'slack': 'slack',
    'jira': 'jira',
    'linear': 'linear',
    'airflow': 'apacheairflow',
    'apache airflow': 'apacheairflow',
    'apache kafka': 'apachekafka',
    'n8n': 'n8n',
    'zapier': 'zapier',
    'oracle netsuite': 'oracle',
    'microsoft dynamics 365': 'dynamics365',
    'zoho crm': 'zoho',
    'sap': 'sap',
    'odoo': 'odoo',
    'shopify': 'shopify',
    'make': 'make',
    'strapi': 'strapi',
    'sanity': 'sanity',
    'tailwind css': 'tailwindcss'
};

function getTechLogo(tool) {
    const key = tool.toLowerCase();
    const devPath = deviconMap[key];
    if (devPath) return `<img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${devPath}" alt="" aria-hidden="true" class="tech-logo" />`;
    const siSlug = simpleIconMap[key];
    if (siSlug) return `<img src="https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/${siSlug}.svg" alt="" aria-hidden="true" class="tech-logo tech-logo-si" />`;
    return '';
}

function renderServicePage(data, slug) {
    const service = (data && data[slug]) ? data[slug] : data;
    if (!service) return `<div class="container" style="padding: 100px 0; text-align: center;"><h2>Service Not Found</h2></div>`;

    const firstTech = Array.isArray(service.tech_stack)
        ? service.tech_stack[0]
        : (service.tech_stack && service.tech_stack.categories ? service.tech_stack.categories[0].tools[0] : '');

    const primaryHref = (service.cta && service.cta.primary_href) || 'contact.html';
    const primaryLabel = (service.cta && service.cta.button_text) || 'Discuss Your Project';

    let statsHtml = '';
    if (service.stats && service.stats.length > 0) {
        statsHtml = `
        <section class="service-stats-section">
            <div class="container service-stats-row">
                ${service.stats.map(s => `
                <div class="fade-in">
                    <h3 class="service-stats-value">${s.value}</h3>
                    <p class="service-stats-label">${s.label}</p>
                </div>`).join('')}
            </div>
        </section>
        `;
    }


    let benefitsHtml = '';
    if (service.benefits && service.benefits.items && service.benefits.items.length > 0) {
        benefitsHtml = `
        <section class="bento-section fade-in content-section">
            <div class="section-header center service-section-header">
                <h4 class="mini-title service-mini-title">${service.benefits.subtitle}</h4>
                <h2 class="service-section-h2">${service.benefits.title}</h2>
            </div>
            <div class="bento-grid">
                ${service.benefits.items.map(b => `
                    <div class="bento-card">
                        <h3 class="bento-title">${b.title}</h3>
                        <p class="bento-desc">${b.desc}</p>
                    </div>
                `).join('')}
            </div>
        </section>
        `;
    }

    let whyUsHtml = '';
    if (service.why_us && service.why_us.items && service.why_us.items.length > 0) {
        whyUsHtml = `
        <section class="bento-section fade-in content-section home-section-shaded home-section-bordered-top home-section-bordered-bottom">
            <div class="section-header center service-section-header">
                <h4 class="mini-title service-mini-title">${service.why_us.subtitle}</h4>
                <h2 class="service-section-h2">${service.why_us.title}</h2>
            </div>
            <div class="bento-grid">
                ${service.why_us.items.map(w => `
                    <div class="bento-card">
                        <h3 class="bento-title">${w.title}</h3>
                        <p class="bento-desc">${w.desc}</p>
                    </div>
                `).join('')}
            </div>
        </section>
        `;
    }

    let industriesHtml = '';
    if (service.industries && service.industries.items && service.industries.items.length > 0) {
        industriesHtml = `
        <section class="bento-section fade-in content-section">
            <div class="section-header center service-section-header">
                <h4 class="mini-title service-mini-title">${service.industries.subtitle}</h4>
                <h2 class="service-section-h2">${service.industries.title}</h2>
            </div>
            <div class="bento-grid">
                ${service.industries.items.map(ind => `
                    <div class="bento-card">
                        <h3 class="bento-title">${ind.title}</h3>
                        <p class="bento-desc">${ind.desc}</p>
                    </div>
                `).join('')}
            </div>
        </section>
        `;
    }

    let appPricingHtml = '';
    if (service.app_pricing && service.app_pricing.tiers && service.app_pricing.tiers.length > 0) {
        appPricingHtml = `
        <section class="bento-section fade-in content-section home-section-shaded home-section-bordered-top home-section-bordered-bottom">
            <div class="section-header center service-section-header">
                <h2 class="service-section-h2">${service.app_pricing.title}</h2>
            </div>
            <div class="grid-3 home-grid-spaced">
                ${service.app_pricing.tiers.map(t => `
                    <div class="pricing-tier">
                        <h3 class="pricing-tier-name">${t.name}</h3>
                        <div class="pricing-tier-price">${t.price}</div>
                        <p class="service-pricing-timeline">${t.timeline}</p>
                        <p class="pricing-tier-desc">${t.includes}</p>
                        <p class="service-pricing-best-for"><strong>Best for:</strong> ${t.best_for}</p>
                    </div>
                `).join('')}
            </div>
        </section>
        `;
    }

    let faqHtml = '';
    if (service.faq && service.faq.length > 0) {
        const normalizedFaq = service.faq.map(item => ({
            q: item.q || item.question,
            a: item.a || item.answer
        }));
        faqHtml = renderFaq({ subtitle: 'QUESTIONS & ANSWERS', title: 'Frequently Asked Questions', items: normalizedFaq });
    }

    return `
    <!-- ════════ HERO (MSME-STYLE CLEAN SPLIT) ════════ -->
    <section class="msme-hero service-hero-clean">
        <div class="msme-hero-inner">
            <div>
                <div class="msme-badge" data-cms-bind="tag">${(service.badge || '').replace(/^[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]\s*/u, '')}</div>
                <h1 data-cms-bind="title">${service.title}</h1>
                <p class="msme-hero-sub" data-cms-bind="subtitle">${service.subtitle}</p>
                <div class="hero-cta-row">
                    <a href="${primaryHref}" ${primaryHref.startsWith('http') ? 'target="_blank"' : ''} class="btn-primary large">${primaryLabel}</a>
                    ${service.cta && service.cta.pricing_url ? `<a href="${service.cta.pricing_url}" class="btn-secondary large">Scope &amp; Sprints</a>` : ''}
                </div>
                <div class="hero-trust">
                    <div class="hero-trust-avatars">
                        <span class="trust-avatar trust-avatar-1" title="Bhu Master (Agritech & Land Registry)">BM</span>
                        <span class="trust-avatar trust-avatar-2" title="Dashak Pharma (Pharmaceutical Supply Chain)">DP</span>
                        <span class="trust-avatar trust-avatar-3" title="Om Group (Automotive Dealership ERP)">OG</span>
                        <span class="trust-avatar trust-avatar-4" title="Workezy (Co-Working Booking Platform)">WZ</span>
                        <span class="trust-avatar trust-avatar-5 trust-avatar-badge" title="138+ Verified Enterprise Client Deployments">138+</span>
                    </div>
                    <span class="hero-trust-text">Trusted by <strong class="trust-count">138+ Enterprise Deliveries</strong> across India &amp; Global Markets</span>
                </div>
            </div>
            <div class="hero-mockup service-hero-mockup">
                <div class="service-hero-screenshot-wrap">
                    <img src="${service.hero_image || 'assets/ui-mockups/hero_code_editor.png'}" alt="${service.hero_image_alt || 'Service demonstration'}" class="service-hero-screenshot" />
                </div>
                ${service.hero_cards ? service.hero_cards.map((c, i) => `
                <div class="float-card float-card-${i+1}">
                    <div class="fc-icon">${renderVectorIcon(c.icon)}</div>
                    <div class="fc-label">${c.label}</div>
                    <div class="fc-value ${c.active ? 'fc-value-active' : ''}">${c.value}</div>
                </div>
                `).join('') : `
                <div class="float-card float-card-1">
                    <div class="fc-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg></div>
                    <div class="fc-label">Projects Delivered</div>
                    <div class="fc-value fc-value-active">138+</div>
                </div>
                <div class="float-card float-card-2">
                    <div class="fc-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
                    <div class="fc-label">Avg. Delivery</div>
                    <div class="fc-value">6 Weeks</div>
                </div>
                `}
            </div>
        </div>
    </section>

    <!-- STATS -->
    ${statsHtml}

    <!-- CORE SOLUTIONS / SUB-SERVICES -->
    <section class="content-section fade-in">
        <div class="container">
            <div class="section-header center service-section-header">
                <h4 class="mini-title service-mini-title">CAPABILITIES</h4>
                <h2 class="service-section-h2">Core Features & Solutions</h2>
            </div>
            
            <div class="service-rich-features">
                ${service.features.map((f, i) => `
                <div class="service-rich-feature-row ${i % 2 !== 0 ? 'reverse' : ''}" ${f.id ? `id="${f.id}"` : ''}>
                    ${f.image ? `
                    <div class="service-rich-feature-image-col">
                        <div class="service-rich-feature-image-wrapper fade-in">
                            <img src="${f.image}" alt="${f.title}" loading="lazy" class="service-rich-feature-img" />
                            <div class="service-rich-feature-glow" style="background: ${f.color};"></div>
                        </div>
                    </div>` : ''}
                    <div class="service-rich-feature-text-col fade-in">
                        <div class="service-rich-feature-icon" style="color: ${f.color}; background: color-mix(in srgb, ${f.color} 15%, transparent);">${renderVectorIcon(f.icon)}</div>
                        <h3 class="service-rich-feature-title">${f.title}</h3>
                        <p class="service-rich-feature-desc">${f.desc}</p>
                        ${f.insight ? `
                        <div class="service-rich-feature-insight">
                            <h4 class="service-rich-insight-label"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="vertical-align:-2px;margin-right:6px;"><path d="M12 2l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></svg>Strategic Insight</h4>
                            <p class="service-rich-insight-text">${f.insight}</p>
                        </div>
                        ` : ''}
                        ${f.tech_stack && f.tech_stack.length > 0 ? `
                        <div class="solutions-tech-row" style="margin-top: 16px;">
                            ${f.tech_stack.map(t => `<div class="solutions-tech-pill">${getTechLogo(t)}<span>${t}</span></div>`).join('')}
                        </div>` : ''}
                    </div>
                </div>
                `).join('')}
            </div>
        </div>
    </section>

    <!-- REMOVED: Free Resources, Proof, Tech Stack & Use Cases -->

    <!-- BENEFITS -->
    ${benefitsHtml}

    <!-- WHY US -->
    ${whyUsHtml}

    <!-- INDUSTRIES -->
    ${industriesHtml}

    <!-- APP PRICING -->
    ${appPricingHtml}

    <!-- DELIVERY PROCESS (STEPPER) -->
    <section class="compare-section fade-in content-section">
        <div class="container">
            <div class="section-header center service-section-header">
                <h4 class="mini-title service-mini-title">THE METHODOLOGY</h4>
                <h2 class="service-section-h2">How We Deliver Quality</h2>
            </div>
            <div class="stepper">
                ${service.process.map(p => `
                    <div class="stepper-step">
                        <h3 class="stepper-title">${p.number}. ${p.title}</h3>
                        <p class="stepper-desc">${p.desc}</p>
                    </div>
                `).join('')}
            </div>
        </div>
    </section>

    <!-- FAQ -->
    ${faqHtml}

    <!-- GRAND CTA -->
    <section class="grand-cta fade-in">
        <div class="container">
            <div class="grand-cta-inner">
                <h2>${service.cta.title}</h2>
                <p>${service.cta.description}</p>
                <a href="${primaryHref}" ${primaryHref.startsWith('http') ? 'target="_blank"' : ''} class="btn-primary service-grand-cta-btn">${primaryLabel}</a>
                ${service.cta.secondary_href ? `<a href="${service.cta.secondary_href}" ${service.cta.secondary_href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''} class="btn-secondary service-grand-cta-btn">${service.cta.secondary_text || 'Contact Us'}</a>` : (service.cta.pricing_url ? `<a href="${service.cta.pricing_url}" class="btn-secondary service-grand-cta-btn">Scope &amp; Sprints</a>` : '')}
            </div>
        </div>
    </section>
    `;
}

function renderAppStore(data) {
    const ts = data.trust_signals || {};
    return `
    <header class="page-header appstore-header">
        <h4 class="mini-title fade-in">${data.header.subtitle}</h4>
        <h1 class="main-heading fade-in appstore-header-title">${data.header.title}</h1>
        <p class="fade-in appstore-callout">${data.positioning_callout}</p>
    </header>

    <!-- Trust Signals -->
    <section class="container fade-in appstore-trust-section">
        <div class="appstore-trust-grid">
            <div class="spec-card appstore-trust-card">
                <div class="appstore-trust-row">
                    <span class="appstore-trust-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="6" y="2" width="12" height="20" rx="2"/><line x1="11" y1="18" x2="13" y2="18"/></svg></span>
                    <p class="appstore-trust-text">${ts.publishing || ''}</p>
                </div>
            </div>
            <div class="spec-card appstore-trust-card">
                <div class="appstore-trust-row">
                    <span class="appstore-trust-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg></span>
                    <p class="appstore-trust-text">${ts.source_code || ''}</p>
                </div>
            </div>
            <div class="spec-card appstore-trust-card">
                <div class="appstore-trust-row">
                    <span class="appstore-trust-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></span>
                    <p class="appstore-trust-text">${ts.payments || ''}</p>
                </div>
            </div>
            <div class="spec-card appstore-trust-card">
                <div class="appstore-trust-row">
                    <span class="appstore-trust-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg></span>
                    <p class="appstore-trust-text">${ts.maintenance || ''}</p>
                </div>
            </div>
        </div>
        <p class="appstore-trust-footnote">Read our full <a href="choosing-a-development-partner.html" class="appstore-trust-link">due-diligence checklist</a> for more detail on each commitment.</p>
    </section>

    <section class="container appstore-apps-section">
        <div class="appstore-apps-list">
            ${data.apps.map(app => `
            <div class="spec-card fade-in appstore-app-card">
                <div class="appstore-app-header">
                    <div class="appstore-app-preview" style="width: 100%; height: 280px; background: linear-gradient(135deg, var(--bg-darker), rgba(255,26,26,0.1)); border-radius: 16px; margin-bottom: 32px; display: flex; align-items: center; justify-content: center; font-size: 4rem; border: 1px solid var(--border-light);"><div style="display:flex;align-items:center;gap:10px;"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="6" y="2" width="12" height="20" rx="2"/><line x1="11" y1="18" x2="13" y2="18"/></svg><span>Architecture &amp; App Blueprint</span></div></div>
                    <div class="appstore-app-info">
                        <h2 class="appstore-app-name">${app.name}</h2>
                        <p class="appstore-app-desc">${app.description}</p>
                    </div>
                </div>

                <h3 class="appstore-tiers-title">Pricing & Delivery Options</h3>
                <div class="appstore-tiers-grid">
                    ${app.tiers.map(tier => `
                    <div class="appstore-tier-card">
                        <h4 class="appstore-tier-name">${tier.name}</h4>
                        <div class="appstore-tier-price">${tier.price}</div>
                        <ul class="appstore-tier-features">
                            ${tier.features.map(f => `<li class="appstore-tier-feature"><span class="appstore-tier-check">✓</span> ${f}</li>`).join('')}
                        </ul>
                    </div>`).join('')}
                </div>
                <div class="appstore-app-cta">
                     <a href="contact.html" class="btn-primary">Discuss Requirements</a>
                </div>
            </div>
            `).join('')}
        </div>
    </section>
    `;
}

function renderLegal(data) {
    return `
    <header class="page-header legal-header">
        <h4 class="mini-title fade-in" data-cms-bind="subtitle">${data.subtitle || ''}</h4>
        <h1 class="main-heading fade-in legal-title" data-cms-bind="title">${data.title}</h1>
        <p class="fade-in legal-effective" data-cms-bind="date">Last updated: ${data.effective_date || ''}</p>
    </header>

    <section class="container fade-in legal-body" data-cms-section="legal-sections">
        ${data.intro ? `<p class="legal-intro">${data.intro}</p>` : ''}
        ${(data.sections || []).map(s => `
            <div class="legal-section">
                <h2 class="legal-section-title">${s.heading || ''}</h2>
                ${(Array.isArray(s.body) ? s.body : String(s.body || '').split(/\n\n+/).filter(Boolean)).map(p => `<p class="legal-para">${p}</p>`).join('')}
                ${s.list && s.list.length ? `<ul class="legal-list">${s.list.map(li => `<li>${li}</li>`).join('')}</ul>` : ''}
            </div>
        `).join('')}
        <div class="legal-contact">
            <p>${data.contact}</p>
        </div>
    </section>
    `;
}

function renderTrustPage(data) {
    return `
    <header class="page-header trust-header">
        <h4 class="mini-title fade-in">${data.header.subtitle}</h4>
        <h1 class="main-heading fade-in trust-header-title">${data.header.title}</h1>
        <p class="fade-in trust-header-intro">${data.intro}</p>
    </header>

    <section class="container trust-checklist-section">
        <div class="trust-checklist-list">
            ${data.checklist.map((item, i) => `
            <div class="spec-card fade-in trust-checklist-card">
                <div class="trust-checklist-header">
                    <span class="trust-checklist-icon">${renderVectorIcon(item.icon)}</span>
                    <h2 class="trust-checklist-principle">${item.principle}</h2>
                </div>
                <div class="trust-checklist-what">
                    <h3 class="trust-checklist-label">What to check</h3>
                    <p class="trust-checklist-what-text">${item.what_to_check}</p>
                </div>
                <div class="trust-checklist-answer">
                    <h3 class="trust-checklist-label trust-checklist-label-accent">How Trai Inc. does it</h3>
                    <p class="trust-checklist-answer-text">${item.trai_answer}</p>
                </div>
            </div>
            `).join('')}
        </div>
    </section>

    <section class="container fade-in trust-closing-section">
        <div class="spec-card trust-closing-card">
            <h2 class="trust-closing-title">${data.closing.title}</h2>
            <p class="trust-closing-text">${data.closing.text}</p>
            <div class="trust-closing-buttons">
                <a href="${data.closing.cta_link}" target="_blank" class="btn-primary">${data.closing.cta_text}</a>
                <a href="app-store.html" class="btn-primary trust-closing-btn-outline">View App Pricing</a>
                <a href="solutions.html" class="btn-primary trust-closing-btn-outline">View Custom Solutions</a>
            </div>
        </div>
    </section>
    `;
}

function renderBlog(data) {
    const postsHtml = data.posts.map(post => `
        <a href="${post.url}" class="blog-card fade-in" data-tag="${post.tag}" style="text-decoration:none;color:inherit;">
            <div class="blog-card-thumb">${post.image
                ? `<img src="${post.image}" alt="${post.title}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" loading="lazy" />`
                : `<span style="font-size:2rem;display:flex;align-items:center;justify-content:center;height:100%;color:var(--accent-color);">${renderVectorIcon(post.emoji, '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>')}</span>`
            }</div>
            <div class="blog-card-body">
                <span class="blog-tag" style="background:color-mix(in srgb, ${post.tag_color} 15%, transparent);color:${post.tag_color};">${post.tag}</span>
                <h3>${post.title}</h3>
                <p>${post.description}</p>
                <div class="blog-card-footer">
                    <span class="blog-card-date">${post.date} · ${post.author} · ${post.read_time}</span>
                    <span class="read-more" style="margin:0;">→</span>
                </div>
            </div>
        </a>
    `).join('');

    return `
    <section class="blog-hero fade-in">
        <div class="container">
            <p class="mini-title">${data.hero.mini_title}</p>
            <h1>${data.hero.title}</h1>
            <p class="blog-hero-desc">${data.hero.description}</p>
        </div>
    </section>

    <div class="container">
        <div class="blog-filters fade-in">
            ${data.filters.map((f, i) => `<button class="blog-filter${i === 0 ? ' active' : ''}" data-filter="${f}">${f}</button>`).join('')}
        </div>

        <a href="${data.featured.url}" class="blog-featured fade-in" data-tag="${data.featured.tag}" style="text-decoration:none;color:inherit;">
            <div class="blog-featured-img">${data.featured.image
                ? `<img src="${data.featured.image}" alt="${data.featured.title}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />`
                : `<span style="font-size:3rem;">${data.featured.emoji}</span>`
            }</div>
            <div class="blog-featured-body">
                <span class="blog-tag" style="background:color-mix(in srgb, ${data.featured.tag_color} 15%, transparent);color:${data.featured.tag_color};">${data.featured.tag}</span>
                <h2>${data.featured.title}</h2>
                <p>${data.featured.description}</p>
                <div class="blog-meta">
                    <span>${data.featured.author}</span>
                    <span class="blog-meta-dot"></span>
                    <span>${data.featured.date}</span>
                    <span class="blog-meta-dot"></span>
                    <span>${data.featured.read_time}</span>
                </div>
                <span class="read-more">Read Article →</span>
            </div>
        </a>

        <div class="blog-grid">
            ${postsHtml}
        </div>

        <div class="blog-newsletter fade-in">
            <h2>${data.newsletter.title}</h2>
            <p>${data.newsletter.description}</p>
            <form class="nl-form">
                <input type="email" name="email" placeholder="${data.newsletter.placeholder}" required>
                <button type="submit">${data.newsletter.button_text}</button>
            </form>
        </div>
    </div>
    `;
}

function renderBlogPost(data) {
    const takeaways = data.takeaways || [
        `Actionable strategic blueprint for ${data.meta.tag || 'enterprise software'} implementation in 2026.`,
        `Production metrics & benchmarks verified by Trai Inc engineering team.`,
        `Direct ROI guidance and enterprise technical considerations.`
    ];

    const tldrHtml = `
        <div class="blog-post-tldr" data-cms-section="tldr">
            <div class="blog-post-tldr-header">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                <span>Executive Summary & Key Takeaways</span>
            </div>
            <ul data-cms-bind="takeaways">
                ${takeaways.map(t => `<li>${t}</li>`).join('')}
            </ul>
        </div>
    `;

    const authorCardHtml = `
        <div class="blog-author-card">
            <div class="blog-author-avatar">TR</div>
            <div class="blog-author-info">
                <div class="blog-author-name-row">
                    <span class="blog-author-name" data-cms-bind="author">${data.meta.author || 'Tushar Rai'}</span>
                    <span class="blog-author-verified">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
                        Verified Author
                    </span>
                </div>
                <div class="blog-author-role">Founder & Principal Architect at Trai Inc</div>
                <p class="blog-author-bio">Architecting enterprise AI infrastructure, autonomous workflows, and modern high-concurrency cloud platforms for startups and scaling enterprises across India.</p>
                <div class="blog-author-socials">
                    <a href="https://www.linkedin.com/in/imtusharrai" target="_blank" rel="noopener noreferrer" class="blog-author-link">LinkedIn Profile →</a>
                    <a href="about.html" class="blog-author-link">Author Profile & Credentials →</a>
                </div>
            </div>
        </div>
    `;

    const contentHtml = data.content.map(block => {
        if (block.type === 'heading') return `<h2>${block.text}</h2>`;
        if (block.type === 'subheading') return `<h3>${block.text}</h3>`;
        return `<p>${block.text}</p>`;
    }).join('');

    const relatedHtml = data.relatedPosts && data.relatedPosts.length ? `
        <div class="blog-post-related">
            <h3>Related Articles</h3>
            <div class="blog-post-related-links">
                ${data.relatedPosts.map(p => `<a href="${p.url}" class="btn-primary" style="padding:10px 20px;">${p.title} →</a>`).join('')}
            </div>
        </div>
    ` : '';

    return `
    <header class="cf-hero-wrapper blog-post-hero">
        <div class="container blog-post-header fade-in">
            <span class="blog-tag" data-cms-bind="tag" style="background:color-mix(in srgb, ${data.meta.tag_color || '#ff2626'} 15%, transparent);color:${data.meta.tag_color || '#ff2626'};">${data.meta.tag || 'Insights'}</span>
            <h1 class="blog-post-title" data-cms-bind="title">${data.meta.title}</h1>
            <div class="blog-post-meta">
                <span data-cms-bind="author">${data.meta.author || 'Tushar Rai'}</span>
                <span style="opacity:0.4;">·</span>
                <span data-cms-bind="date">${data.meta.date || 'July 2026'}</span>
                <span style="opacity:0.4;">·</span>
                <span data-cms-bind="read_time">${data.meta.read_time || '5 min read'}</span>
            </div>
        </div>
    </header>

    ${data.meta.image ? `
    <section class="container blog-post-banner fade-in">
        <img src="${data.meta.image}" alt="${data.meta.title}" data-cms-bind="image" />
    </section>
    ` : ''}

    <article class="container blog-post-body fade-in">
        ${tldrHtml}
        <div data-cms-section="blog-content">
            ${contentHtml}
        </div>
        ${authorCardHtml}
        ${relatedHtml}
    </article>

    <section class="blog-conversion-section">
        <div class="container">
            <div class="blog-conversion-card fade-in">
                <span class="blog-conversion-kicker">TURN IDEAS INTO PRODUCTION CODE</span>
                <h2 class="blog-conversion-title">Build Production AI & Investor-Ready Startups—At Lean Burn</h2>
                <p class="blog-conversion-desc">Whether you need a 30-day working MVP with DPIIT/grant readiness or custom AI agent swarms engineered by senior pods at 40% lower burn—Trai Inc partners with ambitious founders and enterprises to ship real software fast.</p>
                <div class="blog-conversion-actions">
                    <a href="incubator.html" class="btn-primary">Launch Your Startup / MVP →</a>
                    <a href="ai-engineering.html" class="btn-secondary">Scope an AI Project →</a>
                    <a href="contact.html?type=strategy-call" class="btn-outline">Book Strategy Call</a>
                </div>
            </div>
        </div>
    </section>
    `;
}

function renderIndustryLandingPage(data) {
    const statsHtml = data.stats && data.stats.length ? `
    <section class="service-stats-section fade-in">
        <div class="container service-stats-row">
            ${data.stats.map(s => `<div>
                <h3 class="service-stats-value">${s.value}</h3>
                <p class="service-stats-label">${s.label}</p>
            </div>`).join('')}
        </div>
    </section>` : '';

    const modulesHtml = data.modules && data.modules.length ? `
    <section class="container fade-in content-section" style="padding: 70px 24px;">
        <div class="section-header center">
            <h4 class="mini-title">MODULAR ARCHITECTURE</h4>
            <h2>Engineered for ${data.industry}</h2>
            <p class="section-subtitle" style="max-width:640px;margin:12px auto 0;color:var(--text-muted);">
                Production-ready modules built with modern frameworks, bank-grade encryption, and seamless API integrations.
            </p>
        </div>
        <div class="bento-grid" style="grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 24px;">
            ${data.modules.map(m => `
                <div class="bento-card fade-in" style="padding: 28px;">
                    <div class="bento-icon" style="margin-bottom: 16px;">${renderVectorIcon(m.icon)}</div>
                    <h3 style=" font-weight: 700; margin-bottom: 12px; color: var(--text-main);">${m.title}</h3>
                    <p style=" line-height: 1.7; color: var(--text-muted);">${m.desc}</p>
                </div>
            `).join('')}
        </div>
    </section>` : '';

    const caseStudyHtml = data.case_study ? `
    <section class="container fade-in" style="padding: 40px 24px 70px;">
        <div class="spec-card fade-in" style="padding: 40px; border-radius: 20px; background: var(--bg-card); border: 1px solid var(--border-light);">
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 20px;">
                <div style="max-width: 650px;">
                    <div class="mini-title font-bold uppercase" style="color: var(--primary); margin-bottom: 8px;">VERIFIED CASE STUDY</div>
                    <h3 style="margin-bottom: 12px; color: var(--text-main);">${data.case_study.title}</h3>
                    <p style="color: var(--text-muted);">${data.case_study.desc}</p>
                </div>
                <div>
                    <a href="${data.case_study.link}" class="btn-primary" style="padding: 12px 24px; white-space: nowrap;">View Case Study &rarr;</a>
                </div>
            </div>
        </div>
    </section>` : '';

    const faqHtml = data.faqs && data.faqs.length ? `
    <section class="container fade-in content-section" style="padding: 40px 24px 80px; max-width: 860px; margin: 0 auto;">
        <div class="section-header center">
            <h4 class="mini-title">QUESTIONS & ANSWERS</h4>
            <h2>Frequently Asked Questions</h2>
        </div>
        <div style="display: flex; flex-direction: column; gap: 16px; margin-top: 36px;">
            ${data.faqs.map(faq => `
                <div class="spec-card fade-in" style="padding: 24px 28px; border-radius: 14px;">
                    <h3 style=" font-weight: 700; color: var(--text-main); margin-bottom: 10px;">${faq.q}</h3>
                    <p style=" line-height: 1.75; color: var(--text-muted); margin: 0;">${faq.a}</p>
                </div>
            `).join('')}
        </div>
    </section>` : '';

    const whatsappUrl = `https://wa.me/917905495478?text=${encodeURIComponent(`Hi Trai Inc, I am inquiring about ${data.industry} software solutions for my business in Lucknow.`)}`;

    return `
    <!-- ════════ HERO ════════ -->
    <header class="cf-hero-wrapper" style="min-height: auto; padding-top: 140px; padding-bottom: 50px;">
        <div class="container fade-in" style="max-width: 900px; text-align: center; margin: 0 auto;">
            <span class="blog-tag" style="background: color-mix(in srgb, var(--primary) 15%, transparent); color: var(--primary); display: inline-block; margin-bottom: 16px; font-weight: 700;">
                ${data.tag || 'LUCKNOW & UP REGIONAL EXPERTISE'}
            </span>
            <h1 class="solutions-header-title" style="margin-bottom: 20px;">
                ${data.title}
            </h1>
            <p class="solutions-header-desc" style="line-height: 1.65; max-width: 760px; margin: 0 auto 32px; color: var(--text-muted);">
                ${data.hero_desc}
            </p>
            <div style="display: flex; justify-content: center; align-items: center; gap: 16px; flex-wrap: wrap;">
                <a href="contact.html" class="btn-primary large" style="padding: 14px 28px; font-weight: 700;">
                    Schedule Free Technical Consultation &rarr;
                </a>
                <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer" class="whatsapp-btn large" style="display: inline-flex; align-items: center; gap: 8px; padding: 14px 24px; border-radius: 50px; background: #25D366; color: #fff; text-decoration: none; font-weight: 700;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="vertical-align:-2px;margin-right:6px;"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>Direct WhatsApp
                </a>
            </div>
        </div>
    </header>

    ${statsHtml}
    ${modulesHtml}
    ${caseStudyHtml}
    ${faqHtml}

    <!-- ════════ BOTTOM CTA ════════ -->
    <section class="content-section center section-pad-lg border-t-light">
        <div class="container" style="max-width: 700px;">
            <h2 class="mb-8" >Ready to Modernize Your ${data.industry} Operations?</h2>
            <p style="color: var(--text-muted);  line-height: 1.7; margin-bottom: 28px;">
                Speak directly with our engineering leadership in Gomti Nagar, Lucknow. Get a detailed architectural roadmap and sprint delivery timeline within 24 hours.
            </p>
            <div style="display: flex; justify-content: center; gap: 14px; flex-wrap: wrap;">
                <a href="contact.html" class="btn btn-primary" style="padding: 12px 28px;">Book a Discovery Call &rarr;</a>
                <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer" class="whatsapp-btn" style="display: inline-flex; align-items: center; gap: 6px; padding: 12px 24px; border-radius: 50px; background: #25D366; color: #fff; text-decoration: none; font-weight: 700;">
                    Direct WhatsApp
                </a>
            </div>
        </div>
    </section>
    `;
}

// ── Interactive Scope Estimator Event Handlers ──
document.addEventListener("DOMContentLoaded", () => {
    function initEstimator() {
        const trackBtns = document.querySelectorAll("#estTrackOptions .est-option-btn");
        const timelineBtns = document.querySelectorAll("#estTimeline .est-timeline-btn");
        const modulesContainer = document.getElementById("estModules");
        if (!trackBtns.length) return;

        function updateEstimator() {
            const activeTrackBtn = document.querySelector("#estTrackOptions .est-option-btn.active");
            const track = activeTrackBtn ? activeTrackBtn.dataset.track : "mvp";
            const activeTimelineBtn = document.querySelector("#estTimeline .est-timeline-btn.active");
            const timeline = activeTimelineBtn ? activeTimelineBtn.dataset.timeline : "rapid";
            
            const checkedBoxes = Array.from(document.querySelectorAll("#estModules input:checked")).map(i => i.value);

            const titleEl = document.getElementById("resTitle");
            const badgeEl = document.getElementById("resBadge");
            const stackEl = document.getElementById("resStack");
            const milestonesEl = document.getElementById("resMilestones");
            const checklistEl = document.getElementById("resChecklist");
            const podEl = document.getElementById("resPod");
            const ctaEl = document.getElementById("resCta");

            if (track === "mvp") {
                if (titleEl) titleEl.textContent = "30-Day Investor-Ready MVP Architecture";
                if (badgeEl) badgeEl.textContent = "30-Day Launchpad · Seed & Grant Ready";
                if (stackEl) stackEl.innerHTML = "<span class='output-tag'>Next.js 15 (React 19)</span><span class='output-tag'>FastAPI / Node.js</span><span class='output-tag'>PostgreSQL / Cloudflare D1</span><span class='output-tag'>Razorpay / Stripe</span><span class='output-tag'>Docker & GitHub CI/CD</span>";
                if (milestonesEl) milestonesEl.innerHTML = "<strong>Week 1:</strong> UX validation, TAM/SAM model & lean architecture · <strong>Weeks 2–3:</strong> Auth, database schemas, core features & payments · <strong>Week 4:</strong> Admin telemetry, security audits & Investor Data Room.";
                if (checklistEl) checklistEl.innerHTML = "<li>✓ 100% Full IP & Source Code Ownership Handover</li><li>✓ DPIIT Recognition & SISFS Grant (₹50 Lakh) DPR Support</li><li>✓ 12-15 Slide Pitch Deck & 3-Year Audited Financial Model</li><li>✓ Institutional Investor Data Room & Cap Table Structure</li>";
                if (podEl) podEl.textContent = "Staff Software Architect + 2 Senior Full-Stack Engineers";
            } else if (track === "ai-agent") {
                if (titleEl) titleEl.textContent = "Autonomous Multi-Agent System (MAS) Architecture";
                if (badgeEl) badgeEl.textContent = "Enterprise Agentic Automation";
                if (stackEl) stackEl.innerHTML = "<span class='output-tag'>LangGraph / LlamaIndex</span><span class='output-tag'>Python FastAPI</span><span class='output-tag'>Qdrant / pgvector</span><span class='output-tag'>Meta Cloud WhatsApp API</span><span class='output-tag'>Twilio Voice Streams</span>";
                if (milestonesEl) milestonesEl.innerHTML = "<strong>Phase 1 (W1-2):</strong> Agent graph taxonomy, tool definitions & memory buffers · <strong>Phase 2 (W3-4):</strong> Function execution, verification guardrails & CRM hooks · <strong>Phase 3 (W5-6):</strong> Load testing, evaluation benchmarking & production deploy.";
                if (checklistEl) checklistEl.innerHTML = "<li>✓ Zero-Hallucination Guardrails & Deterministic Verification Gates</li><li>✓ Private VPC Isolated Embeddings & Zero Data Retention</li><li>✓ Real-Time HubSpot / Salesforce & Custom DB Connectors</li><li>✓ Human-in-the-Loop Escalation Telemetry</li>";
                if (podEl) podEl.textContent = "Principal AI Architect + 2 Applied ML Engineers";
            } else if (track === "saas") {
                if (titleEl) titleEl.textContent = "Multi-Tenant Enterprise SaaS Platform Architecture";
                if (badgeEl) badgeEl.textContent = "High-Throughput Multi-Tenant SaaS";
                if (stackEl) stackEl.innerHTML = "<span class='output-tag'>Next.js App Router</span><span class='output-tag'>Node.js Microservices</span><span class='output-tag'>PostgreSQL + Redis</span><span class='output-tag'>Stripe Billing & Metering</span><span class='output-tag'>Kubernetes & Terraform</span>";
                if (milestonesEl) milestonesEl.innerHTML = "<strong>Phase 1:</strong> Multi-tenant isolation & RBAC hierarchy · <strong>Phase 2:</strong> Subscription metering & core feature modules · <strong>Phase 3:</strong> High-availability failover, SOC-2 logging & global CDN.";
                if (checklistEl) checklistEl.innerHTML = "<li>✓ Multi-Tenant Schema Partitioning & Row-Level Security</li><li>✓ Automated Stripe Tiered Billing & Usage Metering</li><li>✓ 99.99% Uptime Architecture with Blue/Green Deployments</li><li>✓ SOC-2 Type II Compliance Readiness</li>";
                if (podEl) podEl.textContent = "Principal Systems Architect + 3 Full-Stack Seniors";
            } else if (track === "mobile") {
                if (titleEl) titleEl.textContent = "Cross-Platform 60fps Flutter Mobile Architecture";
                if (badgeEl) badgeEl.textContent = "iOS & Android Unified Codebase";
                if (stackEl) stackEl.innerHTML = "<span class='output-tag'>Flutter 3.x (Dart)</span><span class='output-tag'>Supabase / Firebase</span><span class='output-tag'>SQLite Offline-First Cache</span><span class='output-tag'>Fastlane CI/CD</span><span class='output-tag'>App Store & Play Store</span>";
                if (milestonesEl) milestonesEl.innerHTML = "<strong>Sprint 1:</strong> Responsive mobile UI & state architecture · <strong>Sprint 2:</strong> Offline SQLite caching & background sync · <strong>Sprint 3:</strong> Push notifications, analytics & App Store review submission.";
                if (checklistEl) checklistEl.innerHTML = "<li>✓ Single Codebase with 60fps Native Performance</li><li>✓ Resilient Offline-First SQLite Synchronization</li><li>✓ Apple App Store & Google Play Certification Guarantee</li><li>✓ Biometric FaceID / Fingerprint Authentication</li>";
                if (podEl) podEl.textContent = "Lead Mobile Architect + 2 Cross-Platform Engineers";
            }

            if (ctaEl) {
                ctaEl.href = "contact.html?type=strategy-call&track=" + encodeURIComponent(track) + "&cadence=" + encodeURIComponent(timeline) + "&modules=" + encodeURIComponent(checkedBoxes.join(","));
            }
        }

        trackBtns.forEach(btn => {
            btn.addEventListener("click", () => {
                trackBtns.forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
                updateEstimator();
            });
        });

        timelineBtns.forEach(btn => {
            btn.addEventListener("click", () => {
                timelineBtns.forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
                updateEstimator();
            });
        });

        if (modulesContainer) {
            modulesContainer.addEventListener("change", updateEstimator);
        }

        updateEstimator();
    }

    setTimeout(initEstimator, 100);
});
