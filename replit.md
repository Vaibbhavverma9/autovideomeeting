# Zoom Meeting Automation Tool

## Overview

This is a production-ready Zoom meeting automation web application that enables automated joining of multiple participants (5-50+) to Zoom meetings using headless browser automation. The system provides real-time monitoring, participant management, and comprehensive logging capabilities through a modern React-based dashboard interface.

The application features a two-panel layout with meeting configuration on the left and live participant monitoring on the right, complete with real-time status updates, error handling, and retry mechanisms for failed connections.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **React with TypeScript**: Modern component-based UI using React 18 with full TypeScript support
- **ShadCN/UI Components**: Comprehensive design system using Radix UI primitives with Tailwind CSS styling
- **TanStack Query**: Robust data fetching and caching with optimistic updates and background synchronization
- **Wouter Routing**: Lightweight client-side routing solution
- **WebSocket Integration**: Real-time bidirectional communication for live participant status updates

### Backend Architecture
- **Express.js**: Node.js web framework handling REST API endpoints and WebSocket connections
- **TypeScript**: Full-stack type safety with shared schema definitions
- **WebSocket Server**: Real-time communication using the `ws` library for live updates
- **Puppeteer Service**: Headless browser automation for Zoom meeting interactions
- **Structured Storage Layer**: Abstracted data access patterns supporting multiple storage implementations

### Database & Data Layer
- **Drizzle ORM**: Type-safe database operations with schema-first approach
- **PostgreSQL**: Primary database using Neon serverless PostgreSQL
- **Shared Schema**: Common TypeScript types and validation schemas between client and server
- **Migration System**: Database versioning and schema evolution support

### Real-time Communication
- **WebSocket Architecture**: Persistent connections for instant status updates and log streaming
- **Message Types**: Structured communication with participant status updates, log messages, and meeting state changes
- **Connection Management**: Automatic reconnection with exponential backoff for resilient real-time features

### Browser Automation
- **Puppeteer Integration**: Headless Chrome automation for Zoom web client interactions
- **Concurrent Sessions**: Multi-participant support with individual browser instances
- **Smart Selectors**: Robust DOM element detection with fallback strategies
- **Error Recovery**: Automatic retry mechanisms and detailed error reporting

### Development & Build System
- **Vite**: Fast development server and optimized production builds
- **ESBuild**: Server-side bundling for production deployments
- **TypeScript Compilation**: Strict type checking across the entire codebase
- **Hot Module Replacement**: Development experience with instant feedback

## External Dependencies

### Core Framework Dependencies
- **React Ecosystem**: React 18, React DOM, React Query for state management
- **Express.js**: Web server framework with middleware support
- **TypeScript**: Language and compiler for type safety

### Database & ORM
- **Drizzle ORM**: Type-safe database operations and migrations
- **@neondatabase/serverless**: Serverless PostgreSQL driver
- **Drizzle-Kit**: Database migration and schema management tools

### Browser Automation
- **Puppeteer**: Headless browser control for Zoom automation
- **WebSocket (ws)**: Real-time communication server implementation

### UI & Styling
- **Tailwind CSS**: Utility-first CSS framework
- **Radix UI**: Accessible component primitives (@radix-ui/* packages)
- **Lucide React**: Icon library for consistent iconography
- **Class Variance Authority**: Type-safe CSS-in-JS utility classes

### Form & Validation
- **React Hook Form**: Performant form handling with minimal re-renders
- **Zod**: Schema validation and TypeScript integration
- **@hookform/resolvers**: Form validation resolver for Zod schemas

### Build & Development Tools
- **Vite**: Development server and build tool
- **ESBuild**: Fast JavaScript bundler for server-side code
- **PostCSS**: CSS processing with Autoprefixer
- **TSX**: TypeScript execution for development server

### Session & Storage
- **connect-pg-simple**: PostgreSQL session store for Express sessions
- **Nanoid**: URL-safe unique ID generation

### Development Environment
- **Replit Integration**: Development environment optimizations and error handling
- **WebSocket Constructor**: Custom WebSocket implementation for serverless environments