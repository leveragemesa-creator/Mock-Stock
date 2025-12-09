# MockTrade - Stock Trading Platform

## Overview

MockTrade is a full-stack mock stock trading platform designed for college events. It enables users to trade virtual stocks, compete with other teams via rankings, and learn investing concepts in a simulated environment. The platform features both user and admin panels, real-time price updates via Socket.IO, session-based authentication, and a React/Vite frontend with an Express backend.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite with custom plugins for Replit integration
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state, React Context for auth state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming (light/dark mode support)
- **Real-time Updates**: Socket.IO client for live price updates and market status

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript (ESM modules)
- **API Design**: RESTful endpoints under `/api/*` prefix
- **Session Management**: express-session with cookie-based authentication
- **Real-time Communication**: Socket.IO server integrated with HTTP server
- **Password Security**: bcrypt for password hashing

### Data Storage
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Database Migrations**: Drizzle Kit for schema management (`db:push` command)
- **In-Memory Fallback**: `server/storage.ts` provides a storage interface (currently in-memory, designed for PostgreSQL integration)

### Key Data Models
- **Users**: Team accounts with email, password, funds tracking, and role (user/admin)
- **Stocks**: Trading instruments with price tracking, volatility ratings, and freeze capability
- **Orders**: Buy/sell orders (market and limit types) with status tracking
- **Holdings**: User portfolio positions with average price calculations
- **Transactions**: Historical trade records
- **News**: Market news items with stock associations and sentiment impact
- **MarketConfig**: Global trading settings (market open/close, end time)

### Authentication Flow
- Session-based authentication using express-session
- Login/Register endpoints at `/api/auth/*`
- Auth context provider on frontend manages user state
- Protected routes redirect unauthenticated users to login
- Role-based access control (user vs admin dashboards)

### Real-time Features
- Socket.IO broadcasts price updates to all connected clients
- Market status changes (open/close) propagated instantly
- News alerts pushed to users when admin publishes

## External Dependencies

### Database
- **PostgreSQL**: Primary database (configured via `DATABASE_URL` environment variable)
- **connect-pg-simple**: PostgreSQL session store for express-session

### Frontend Libraries
- **Radix UI**: Accessible UI primitives (dialogs, dropdowns, tabs, etc.)
- **TanStack React Query**: Data fetching and caching
- **Socket.IO Client**: Real-time WebSocket communication
- **date-fns**: Date formatting and manipulation
- **Lucide React**: Icon library

### Backend Libraries
- **Socket.IO**: WebSocket server for real-time features
- **bcrypt**: Password hashing
- **Drizzle ORM**: Database queries and schema management
- **Zod**: Schema validation (with drizzle-zod integration)

### Build & Development
- **Vite**: Frontend bundling with HMR
- **esbuild**: Server-side bundling for production
- **tsx**: TypeScript execution for development