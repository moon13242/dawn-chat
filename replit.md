# CypherChat - Decentralized P2P Encrypted Messaging

## Overview

CypherChat is a privacy-first, peer-to-peer encrypted messaging application designed for the DAWN Black Box network. It enables direct communication between peers without any centralized servers, using end-to-end encryption with no metadata leakage. The application combines a cypherpunk aesthetic with modern messaging UX, emphasizing security and user sovereignty.

**Core Philosophy**: "Encrypted by default, visible by design" - every message is encrypted end-to-end, stored persistently in PostgreSQL, and ready for mesh networking.

## DAWN Black Box Deployment

CypherChat is containerized and ready to run on DAWN Black Box devices:

- **Docker Container**: Full Docker support with docker-compose.yml
- **Linux Container**: Can run in LXC containers
- **Standalone**: Direct installation on Linux systems
- **Persistent Storage**: PostgreSQL database survives restarts
- **Recovery System**: Email-based identity recovery (with password encryption)
- **Multi-Device**: Export/import identity across devices

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript using Vite as the build tool and development server.

**UI Component System**: Built on shadcn/ui with Radix UI primitives, providing accessible, composable components styled with Tailwind CSS. The design system follows a "New York" style variant with custom cypherpunk theming (cyber-green accent colors, dark mode, monospace fonts for technical elements).

**State Management**: TanStack Query (React Query) handles all server state, caching, and data synchronization. Local state is managed with React hooks.

**Routing**: Wouter provides lightweight client-side routing.

**Design System**: Custom Tailwind configuration with cyber-themed color palette (cyber-green primary, dark backgrounds), custom spacing primitives, and typography system using Inter for UI and JetBrains Mono for technical elements (peer IDs, keys).

### Backend Architecture

**Server Framework**: Express.js running on Node.js with TypeScript.

**Real-time Communication**: WebSocket server (ws library) for bi-directional communication, peer status updates, and instant message delivery. Each client maintains a persistent WebSocket connection identified by their peer ID.

**Storage Strategy**: PostgreSQL database via Drizzle ORM implementing `IStorage` interface:
- Production: `DatabaseStorage` using PostgreSQL with Neon serverless driver
- Tables: users, peers, messages, recovery_codes
- Persistent storage survives application restarts
- Supports email-based recovery with encrypted private key backups

**Cryptography**: 
- Server-side: Node.js crypto module using ECDH (secp256k1 curve) for key exchange and AES-256-GCM for message encryption
- Client-side: Web Crypto API using ECDH (P-256 curve) for key derivation and AES-GCM for encryption/decryption
- Each peer generates an ECDH key pair; shared secrets are derived for each peer relationship and cached locally

**Session Management**: Uses express-session with connect-pg-simple for PostgreSQL session storage (when database is provisioned).

### Data Models

**Users Table**:
- Unique user ID (client-generated UUID with "peer-" prefix)
- Email address (unique, for recovery)
- Display name
- Public key (ECDH public key in JWK format)
- Encrypted private key (password-encrypted backup)

**Peers Table**:
- Unique peer ID (client-generated UUID with "peer-" prefix)
- Display name
- Public key (ECDH public key in JWK format)
- Connection status (online/offline)
- Last seen timestamp

**Messages Table**:
- Auto-generated UUID
- Sender and receiver peer IDs
- Encrypted content (format: `ciphertext:::IV`)
- Encryption flag
- Delivery status (sent/delivered)
- Timestamp

**Recovery Codes Table**:
- Auto-generated UUID
- Email address
- 6-digit recovery code
- Expiration timestamp (15 minutes)
- Used flag

### Encryption Flow

1. Each peer generates an ECDH key pair on first launch (stored in localStorage)
2. When adding a peer, public keys are exchanged via QR code or connection string
3. Shared encryption keys are derived using ECDH and cached in memory
4. Messages are encrypted client-side with AES-GCM before transmission
5. IV (initialization vector) is transmitted alongside ciphertext
6. Recipients decrypt using their cached shared key

### Communication Patterns

**WebSocket Protocol**:
- `chat_message`: Encrypted message broadcast
- `message_sent`: Acknowledgment of sent message
- `peer_status`: Online/offline status updates

**HTTP Fallback**: REST API endpoints for message sending and peer management when WebSocket is unavailable.

**Peer Discovery**: Manual peer addition via QR code scanning or JSON connection string sharing (contains peer ID, name, and public key).

## External Dependencies

### Core Infrastructure

**Database**: PostgreSQL via Neon serverless driver (@neondatabase/serverless), with Drizzle ORM for schema management and migrations. Database connection configured via `DATABASE_URL` environment variable.

**WebSocket**: Native ws library for real-time bidirectional communication.

### UI & Styling

**Component Library**: Radix UI primitives (@radix-ui/*) for accessible, unstyled components including dialogs, dropdowns, tooltips, tabs, and form controls.

**Styling**: Tailwind CSS with PostCSS for utility-first styling and custom design tokens.

**Icons**: Lucide React for consistent iconography.

**Utilities**: 
- class-variance-authority for component variant management
- clsx and tailwind-merge for conditional class composition

### Development Tools

**Build System**: 
- Vite for fast development server and optimized production builds
- esbuild for server-side bundling
- tsx for TypeScript execution in development

**Type Safety**: TypeScript with strict mode enabled across client, server, and shared modules.

**Code Quality**: 
- Zod for runtime type validation and schema generation
- Drizzle-zod for generating Zod schemas from database schema

### Fonts

**Google Fonts**: Inter (sans-serif for UI) and JetBrains Mono (monospace for technical elements) loaded via CDN.

### Third-Party Integrations

**QR Code Generation**: qrcode.react for generating peer connection QR codes.

**Date Formatting**: date-fns for human-readable timestamp formatting.

**Form Validation**: React Hook Form with @hookform/resolvers for form state management and validation.

### Replit-Specific

Development plugins for Replit environment:
- @replit/vite-plugin-runtime-error-modal
- @replit/vite-plugin-cartographer (dev only)
- @replit/vite-plugin-dev-banner (dev only)