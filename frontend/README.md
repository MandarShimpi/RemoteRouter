# RemoteRouter Frontend

Production-ready React + TypeScript + Vite + Tailwind CSS frontend for the RemoteRouter backend.

## Stack
- **React** + **TypeScript** + **Vite** + **Tailwind CSS** + **Lucide icons**
- Separate `frontend/` directory
- Vercel-compatible configuration
- ₹0 deployment cost (Vercel free tier + Render backend)

## Live Backend
- **API**: https://remoterouter-1.onrender.com
- **Health**: https://remoterouter-1.onrender.com/api/health
- **Jobs**: https://remoterouter-1.onrender.com/api/jobs
- **API Docs**: https://remoterouter-1.onrender.com/docs

## Build Status
- **TypeScript** (`tsc -b`): ✅ Passes
- **Vite Production Build**: ✅ Succeeds (2228 modules transformed)
- Output: `dist/index.html`, `dist/assets/index-*.css`, `dist/assets/index-*.js`

## Features
- Connects to existing `/api/health` and `/api/jobs` endpoints
- URL query parameters for search/filter sharing
- Debounced keyword search (300ms)
- Skeleton loading, empty, and error states
- Job details view with apply links
- Responsive, accessible, content-first layout
- Clean, minimal, professional design (Linear/Vercel inspired)
- No gradients, no glassmorphism, no floating decorations

## Available Scripts
| Script | Description |
|--------|-------------|
| `npm run build` | Build production bundle |
| `npm run dev` | Start development server |
| `npm run lint` | Run linting (oxlint) |

## Deployment
- **Frontend**: Vercel free tier (`vercel` or `vercel --prod`)
- **Backend**: Render free tier (already deployed at `https://remoterouter-1.onrender.com`)
- **Total Cost**: ₹0 (both on free tiers)

## Development
```bash
# Install
npm install

# Type-check
npx tsc -b

# Build production
npm run build

# Dev server
npm run dev
```