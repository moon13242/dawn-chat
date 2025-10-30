# CypherChat - P2P Encrypted Messaging for DAWN Black Box

**Privacy-first, peer-to-peer encrypted messaging application designed for the DAWN Black Box network.**

## 🎯 DAWN Hackathon Submission

CypherChat is built specifically for DAWN's Black Box as a **Linux container application** that demonstrates:

- ✅ **Cypherpunk Privacy**: End-to-end encrypted messaging with zero metadata leakage
- ✅ **User Sovereignty**: Your keys, your data, your control
- ✅ **Decentralized Communication**: P2P messaging without centralized servers
- ✅ **Black Box Ready**: Runs as Docker container or standalone service
- ✅ **Mesh Network Compatible**: Works within DAWN's decentralized infrastructure

## 🚀 Quick Start on DAWN Black Box

### Docker Deployment (Recommended)

```bash
# Clone repository
git clone <your-repo-url>
cd cypherchat

# Run with Docker Compose (automatic database setup)
docker-compose up -d

# Check startup logs
docker-compose logs -f cypherchat

# Access at http://localhost:5000
```

The container automatically creates the database schema on first startup.

### Manual Installation

```bash
npm install
export DATABASE_URL="postgresql://user:password@localhost:5432/cypherchat"
npm run db:push
npm start
```

## 🔐 Key Features

### 1. End-to-End Encryption
- **ECDH (P-256)** key exchange
- **AES-256-GCM** message encryption
- **Perfect Forward Secrecy**
- Keys never leave your device

### 2. Persistent Storage
- PostgreSQL database for message history
- Survives Black Box restarts
- Encrypted identity backups

### 3. Account Recovery
- Email-based recovery system
- Password-encrypted private key backup
- Multi-device identity export/import

### 4. Peer Discovery
- QR code-based peer addition
- Manual connection strings
- Real-time online/offline status

## 📱 How It Works

1. **Setup**: Enter your name and optionally provide email for recovery
2. **Add Peers**: Scan QR codes or share connection strings
3. **Chat Securely**: All messages encrypted end-to-end
4. **Backup Identity**: Export your identity to use on multiple devices

## 🏗️ Architecture

- **Frontend**: React + TypeScript + Tailwind CSS
- **Backend**: Node.js + Express + WebSocket
- **Database**: PostgreSQL with Drizzle ORM
- **Encryption**: Web Crypto API + Node.js crypto module

## 🌐 Why CypherChat on Every Black Box?

### 1. Privacy First
No corporate surveillance, no metadata collection, no third-party access to your communications.

### 2. True Decentralization
Each Black Box becomes an independent communication node, aligned with DAWN's vision of user-owned infrastructure.

### 3. Mesh Network Ready
Works within DAWN's peer-to-peer network, enabling communication even during internet outages.

### 4. User Sovereignty
Complete control over your identity, keys, and data. Export/import across devices freely.

## 📖 Documentation

- [DAWN Deployment Guide](./DAWN_DEPLOYMENT.md) - Detailed setup instructions
- [Technical Architecture](./replit.md) - System design and implementation

## 🔧 Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Push database schema
npm run db:push

# Build for production
npm run build
```

## 🛡️ Security

- All messages encrypted client-side before transmission
- Private keys stored only in browser localStorage
- Optional encrypted backup with user-chosen password
- Recovery codes expire after 15 minutes
- PBKDF2 with 100,000 iterations for password derivation

## 🌟 Future Enhancements

- [ ] Group chat functionality
- [ ] File sharing with encryption
- [ ] Voice/video calls over WebRTC
- [ ] Offline message queue
- [ ] Integration with DAWN token incentives
- [ ] Mobile app (React Native)

## 📄 License

MIT License - See LICENSE file for details

## 🤝 Contributing

Built for the DAWN Black Box Hackathon. Contributions welcome!

---

**CypherChat** - Bringing cypherpunk values to the DAWN decentralized network.
