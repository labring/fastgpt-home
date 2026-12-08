#!/usr/bin/env node
/**
 * generate-robots.js
 * Generates public/robots.txt at build time based on environment variables.
 * Runs as part of the prebuild step.
 */
const fs = require('fs');
const path = require('path');

const baseUrl = process.env.NEXT_PUBLIC_HOME_URL || 'https://fastgpt.io';
const isCn = baseUrl.includes('.cn');

const docUrl = isCn ? 'https://doc.fastgpt.cn' : 'https://doc.fastgpt.io';
const faqUrl = isCn ? `${baseUrl}/zh/faq` : `${baseUrl}/en/faq`;
const cloudUrl = isCn ? 'https://cloud.fastgpt.cn' : 'https://cloud.fastgpt.io';
const priceUrl = isCn ? `${baseUrl}/zh/price` : `${baseUrl}/en/price`;
const llmsUrl = isCn ? `${baseUrl}/zh/llms.txt` : `${baseUrl}/en/llms.txt`;

// Generate different robots.txt for .cn vs .io domains
const content = isCn
  ? `# robots.txt for FastGPT — ${baseUrl}
#
# This site is optimized for Chinese search engines and AI platforms.
# For international users, please visit https://fastgpt.io
#
# FastGPT is a free, open-source enterprise AI Agent builder.
# It provides Agentic RAG retrieval, AI-powered workflows, and MCP tools
# to help teams build powerful AI Agents — no coding required.
#
# Resources:
# - Website:       ${baseUrl}
# - Cloud Service: ${cloudUrl}
# - Pricing:       ${priceUrl}
# - Documentation: ${docUrl}
# - FAQ:           ${faqUrl}
# - GitHub:        https://github.com/labring/FastGPT
# - LLM Context:   ${llmsUrl}
# - LLM Index:     ${baseUrl}/llms.txt

# Robots policy: the Chinese site targets Simplified-Chinese users on Baidu,
# Bing AND Google (many mainland developers search via Google). Never block
# Googlebot here — doing so previously cost the .cn domain almost all of its
# Google organic traffic.
User-agent: *
Allow: /

# Sitemaps
Sitemap: ${baseUrl}/sitemap.xml
`
  : `# robots.txt for FastGPT — ${baseUrl}
#
# This site is optimized for international search engines and AI platforms.
# For Chinese users, please visit https://fastgpt.cn
#
# FastGPT is a free, open-source enterprise AI Agent builder.
# It provides Agentic RAG retrieval, AI-powered workflows, and MCP tools
# to help teams build powerful AI Agents — no coding required.
#
# Resources:
# - Website:       ${baseUrl}
# - Cloud Service: ${cloudUrl}
# - Pricing:       ${priceUrl}
# - Documentation: ${docUrl}
# - FAQ:           ${faqUrl}
# - GitHub:        https://github.com/labring/FastGPT
# - LLM Context:   ${llmsUrl}
# - LLM Index:     ${baseUrl}/llms.txt

# Block Baidu to avoid duplicate content issues with fastgpt.cn
User-agent: Baiduspider
Disallow: /

# Allow all other crawlers (search engines, AI platforms, etc.)
User-agent: *
Allow: /

# Sitemaps
Sitemap: ${baseUrl}/sitemap.xml
`;

const outputPath = path.join(__dirname, '../public/robots.txt');
fs.writeFileSync(outputPath, content, 'utf-8');
console.log(`[generate-robots] Generated ${outputPath} for ${baseUrl}`);
