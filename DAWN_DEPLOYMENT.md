# CypherChat - DAWN Black Box Deployment Guide

## Overview

CypherChat is a privacy-first, peer-to-peer encrypted messaging application designed specifically for the DAWN Black Box network. It enables secure, decentralized communication without relying on centralized servers.

## Why CypherChat Should Be on Every Black Box

### 1. **Privacy-First Architecture**
- End-to-end encryption using ECDH + AES-256-GCM
- No metadata leakage - messages are encrypted before leaving your device
- All encryption keys stored locally, never on servers
- Zero-knowledge design - even the Black Box can't decrypt your messages

### 2. **True Decentralization**
- Peer-to-peer messaging without central servers
- Each Black Box becomes a communication node
- Works within the DAWN mesh network
- Survives internet outages through local mesh connectivity

### 3. **User Sovereignty**
- Your keys, your data, your control
- Identity recovery through email backup (optional)
- Export/import identity across multiple devices
- No corporate surveillance or data harvesting

### 4. **Perfect for DAWN's Vision**
- Aligns with user-owned infrastructure philosophy
- Leverages Black Box's compute capabilities
- Demonstrates DePIN potential for communication
- Enables private communication for Black Box operators

## Deployment on DAWN Black Box

### Option 1: Docker Container (Recommended)

```bash
# Clone the repository
git clone <repository-url>
cd cypherchat

# Build and run with Docker Compose (automatic migration)
docker-compose up -d

# Check logs to verify startup
docker-compose logs -f cypherchat

# Access at http://localhost:5000
```

**Note**: The container automatically runs database migrations on startup, so no manual setup is required.

### Option 2: Linux Container (LXC)

```bash
# Create LXC container
lxc launch ubuntu:22.04 cypherchat

# Enter container
lxc exec cypherchat -- bash

# Inside container:
apt update && apt install -y nodejs npm postgresql
git clone <repository-url>
cd cypherchat
npm install
npm run db:push
npm start
```

### Option 3: Direct Installation

```bash
# Install dependencies
sudo apt update
sudo apt install -y nodejs npm postgresql

# Clone and setup
git clone <repository-url>
cd cypherchat
npm install

# Setup database
export DATABASE_URL="postgresql://user:password@localhost:5432/cypherchat"
npm run db:push

# Start application
npm run dev
```

## Network Configuration

### Port Requirements
- **5000**: HTTP/WebSocket server
- **5432**: PostgreSQL database (internal)

### Mesh Network Integration
CypherChat can be accessed by other Black Boxes on the local DAWN network via:
- Local IP: `http://<black-box-ip>:5000`
- Mesh network: Configured through DAWN protocol

## Security Features

### Encryption
- **ECDH (P-256)** for key exchange
- **AES-256-GCM** for message encryption
- **PBKDF2** (100,000 iterations) for password-based key derivation
- **Perfect Forward Secrecy** through ephemeral key exchanges

### Data Storage
- Messages stored encrypted in PostgreSQL
- Private keys never leave the client device
- Optional encrypted backup to database with user password

### Recovery
- Email-based recovery with 6-digit codes
- Encrypted private key backup
- Multi-device identity export/import

## Use Cases on DAWN Black Box

1. **Private Family Communication**
   - Secure messaging within household
   - No dependency on external services
   - Works even during internet outages

2. **Local Community Networks**
   - Neighborhood communication via mesh
   - Privacy-preserving community coordination
   - Emergency communication system

3. **Business Communications**
   - Encrypted internal messaging
   - No third-party data access
   - Compliance with privacy regulations

4. **Developer/Tech Enthusiast Networks**
   - Cypherpunk-aligned communication
   - Technical discussions without surveillance
   - Experimentation with P2P protocols

## Technical Specifications

### System Requirements
- **CPU**: 1 core (2+ recommended)
- **RAM**: 512MB minimum (1GB+ recommended)
- **Storage**: 1GB minimum for application + database
- **Network**: HTTP/HTTPS access, WebSocket support

### Tech Stack
- **Frontend**: React + TypeScript + Tailwind CSS
- **Backend**: Node.js + Express + WebSocket
- **Database**: PostgreSQL
- **Encryption**: Web Crypto API + Node.js crypto module

## Monitoring & Maintenance

### Health Checks
```bash
# Check application status
curl http://localhost:5000/api/peers

# Check database
psql $DATABASE_URL -c "SELECT COUNT(*) FROM peers;"
```

### Logs
```bash
# Docker logs
docker-compose logs -f cypherchat

# System logs
journalctl -u cypherchat -f
```

## Future Enhancements

- [ ] Integration with DAWN mesh routing
- [ ] Offline message queue for disconnected peers
- [ ] Group chat functionality
- [ ] File sharing with encryption
- [ ] Voice/video calls over WebRTC
- [ ] Integration with DAWN token incentives

## Support

For issues or questions:
- GitHub Issues: <repository-url>/issues
- DAWN Discord: [Link to DAWN community]

## License

[Your chosen license]

---

**CypherChat** - Bringing cypherpunk values to the DAWN decentralized network.
