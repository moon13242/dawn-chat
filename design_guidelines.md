# CypherChat Design Guidelines

## Design Approach

**Reference-Based Approach** drawing from privacy-focused messaging applications (Signal, Telegram, Matrix/Element) with a strong cypherpunk aesthetic. The design must convey trust, security, and technical sophistication while maintaining excellent usability.

**Core Philosophy**: "Encrypted by default, visible by design" - every visual element should reinforce the privacy-first, decentralized nature of the platform.

## Visual Identity

### Aesthetic Direction
Cypherpunk terminal aesthetic with modern messaging UX:
- Dark, high-contrast interface reminiscent of hacker terminals
- Monospace fonts for technical elements (addresses, keys, IDs)
- Subtle grid patterns or circuit-board inspired backgrounds
- Green accent color as primary (classic terminal green: #00ff41 or similar neon green)
- Glowing effects on active elements suggesting encryption/data flow
- Sharp, geometric UI elements

### Typography System

**Primary Font**: Inter or similar modern sans-serif via Google Fonts
- Chat messages: Regular weight, 15px-16px
- Message sender names: Semibold, 14px
- Timestamps: Regular, 12px, reduced opacity

**Technical Font**: JetBrains Mono or Fira Code (monospace)
- Peer IDs: 13px
- Encryption keys: 12px
- Status messages: 13px

**Hierarchy**:
- Page headers: 28px, bold
- Section titles: 20px, semibold
- Body text: 15px, regular
- Metadata: 12px-13px, regular

### Layout System

**Spacing Primitives**: Use Tailwind units of 2, 4, 6, and 8 consistently
- Component padding: p-4, p-6
- Section margins: m-6, m-8
- Element gaps: gap-4, gap-6
- Small spacing: p-2, m-2 for tight layouts

**Grid Structure**:
- Main layout: Full viewport split (sidebar + main content area)
- Chat bubbles: Natural width with max-w-lg
- Peer list: Single column, full width cards

## Core Components

### Navigation & Structure

**Main Dashboard Layout**:
- Left sidebar (280px fixed): Peer list, connection status, settings access
- Main area (flexible): Active chat window or dashboard view
- Top bar (60px): Connection status indicators, encryption badge, settings icon
- No traditional navigation menu - direct access to all functions from sidebar

**Peer Discovery Panel**:
- Floating modal or dedicated screen
- QR code generator prominently displayed (256x256px minimum)
- Local network scan results in real-time list
- Manual peer address input field

### Chat Interface

**Message Layout**:
- Sent messages: Right-aligned, dark background with green accent border
- Received messages: Left-aligned, slightly lighter dark background
- Message bubbles: Rounded corners (rounded-2xl), padding p-3 to p-4
- Avatar/identicons: 40px circular, positioned at message start
- Timestamps: Below messages, right-aligned, opacity-60

**Input Area**:
- Fixed bottom bar, elevated above chat
- Single-line input expanding to multi-line
- Send button: Green accent, icon-only or with text
- Attachment/options icons on left side
- Height: min-h-16, expanding as needed

**Chat Features**:
- Encryption indicator: Always-visible lock icon with key fingerprint tooltip
- Delivery status: Small checkmarks (sent/delivered/read)
- Self-destruct timer: Optional countdown badge on messages
- Message grouping: Stack consecutive messages from same sender

### Peer Management

**Peer Cards** (in sidebar):
- Height: h-20
- Layout: Avatar (left), name + last message preview (center), timestamp + unread badge (right)
- Hover state: Subtle green glow or border highlight
- Active chat: Green left border (border-l-4)
- Connection status dot: Top-right of avatar (green=online, gray=offline)

**Connection Status Dashboard**:
- Network topology visualization (optional canvas/SVG)
- Active peer count: Large number with "Connected Peers" label
- Encryption status: Green badge "End-to-End Encrypted"
- Data transfer stats: Minimal, text-based

### Forms & Inputs

**All Input Fields**:
- Dark background with subtle border
- Green focus ring (ring-2 ring-green-500)
- Padding: px-4 py-3
- Rounded: rounded-lg
- Monospace font for technical inputs (peer addresses, keys)

**Buttons**:
Primary (Send, Connect): Green background, white text, hover glow effect
Secondary (Cancel, Options): Border only, green border, green text
Danger (Delete, Disconnect): Red accent replacing green

### Data Display

**Encryption Indicators**:
- Lock icon with text "E2E Encrypted" in top bar
- Key fingerprint: Collapsible section showing full hash in monospace
- Verification status: Green checkmark for verified peers

**Status Messages**:
- Centered, italic, reduced opacity
- Examples: "Connection established", "Peer joined", "Message encrypted"
- Small text (text-sm), padding py-2

## Animations

**Minimal, purposeful animations only**:
- Message send: Subtle slide-in from right (150ms)
- Message receive: Subtle slide-in from left (150ms)
- Peer connection: Green pulse on avatar (once)
- Typing indicator: Animated dots (standard)
- NO scroll animations, NO page transitions, NO decorative effects

## Images

**No traditional hero image** - this is a utility application.

**Visual Elements**:
1. **QR Code**: Dynamically generated for peer connection sharing
2. **Identicons/Avatars**: Deterministically generated from peer IDs (Jdenticon or similar)
3. **Background Texture**: Subtle grid pattern or circuit board traces at 5% opacity
4. **Icon Set**: Heroicons (outline style) for all UI elements

**Iconography Focus**:
- Lock/encryption icons: Prominent throughout
- Send: Paper plane or arrow
- Connect: Link or handshake icon
- Settings: Gear icon
- Status dots: Colored circles (green/gray/red)

## Accessibility & Quality

- All interactive elements: Minimum touch target 44x44px
- Contrast ratios: WCAG AA minimum (green text on dark background must be bright enough)
- Focus indicators: Always visible green ring
- Keyboard navigation: Full support for all functions
- Screen reader labels: All icons and status indicators

## Technical Constraints

**Dark Theme Foundation**:
- Background: #0a0a0a or similar very dark gray
- Surface/cards: #1a1a1a
- Borders: #2a2a2a
- Text primary: #ffffff
- Text secondary: #a0a0a0
- Accent green: #00ff41 or similar neon green

**Performance**:
- No heavy animations
- Optimize for chat scrolling (virtualized lists for long conversations)
- Lazy load message history
- WebSocket-powered real-time updates

This design creates a visually striking, trust-inducing interface that screams "encrypted, private, decentralized" while maintaining excellent usability for a messaging application. The cypherpunk aesthetic differentiates it from consumer messaging apps while the familiar chat patterns ensure immediate usability.