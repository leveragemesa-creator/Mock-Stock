# Design Guidelines: Mock Stock Trading Platform

## Design Approach
**System-Based Approach**: Material Design principles with financial trading platform conventions. Prioritizing information density, real-time data clarity, and rapid decision-making workflows.

## Core Design Principles

### Typography Hierarchy
- **Font Family**: Inter (primary) via Google Fonts CDN
- **Headings**: 
  - H1: 2xl/3xl, font-semibold (Dashboard titles)
  - H2: xl/2xl, font-semibold (Section headers)
  - H3: lg/xl, font-medium (Card titles)
- **Body**: base/sm, font-normal (Content, descriptions)
- **Data/Numbers**: mono font-family for prices, quantities, percentages (tabular-nums)
- **Micro-text**: xs, font-medium (Labels, timestamps)

### Layout System
**Spacing Units**: Strict adherence to 4, 8, 12, 16, 24 (p-1, p-2, p-3, p-4, p-6)
- Component padding: p-4 to p-6
- Section spacing: gap-4 to gap-6
- Card margins: m-4
- Dense data tables: p-2 to p-3

### Color Strategy (NO specific colors mentioned, structure only)
- Primary: Trading action colors (reserved for Buy/Sell CTAs)
- Success/Danger: Positive/negative price movements
- Neutral: Background layers, borders, disabled states
- Semantic: Green gains, Red losses (text and backgrounds)

## Component Library

### Navigation
- **Top Navigation Bar**: Sticky header with logo, market timer, user funds summary, logout
- **Admin Navigation**: Tabbed interface (Price Control | News | Market Settings | Rankings)
- **User Navigation**: Tabbed sections (Stocks | News | Portfolio)

### Stock Display Cards
- Compact grid layout (3-4 columns desktop, 1-2 mobile)
- Card structure: Stock symbol (bold), company name (muted), current price (large), percentage change (colored badge), mini sparkline
- Hover state: Subtle lift with shadow increase
- Click: Navigate to detail page

### Data Tables
- **Holdings Table**: Symbol | Quantity | Avg Price | Current Price | P&L (colored)
- **Transaction History**: Time | Type (badge) | Stock | Qty | Price | Total
- **Rankings Table**: Rank | Team | Portfolio Value | P&L | Change
- Alternating row backgrounds for readability
- Sticky headers on scroll

### Order Modal
- Centered overlay with backdrop blur
- Stock info header (name, current price)
- Radio buttons for Market/Limit selection
- Number inputs with increment/decrement buttons
- Live calculation display (Total Cost/Proceeds)
- Dual CTAs: Cancel (ghost) | Place Order (primary)

### Charts & Visualizations
- **Price Charts**: Line charts with area fill, gridlines, tooltips on hover
- **Portfolio Pie Chart**: Holdings distribution
- Use Recharts or Chart.js via CDN

### Admin Controls
- **Price Update Panel**: Grid of stock rows with current price, input field, quick % buttons (+5%, -5%, +10%, -10%)
- **News Publisher**: Large text area, dropdown selectors, impact badges preview
- **Market Controls**: Toggle switches for open/close, time picker for countdown

### News Cards
- Timeline layout with vertical connector line
- Impact badge (colored pill: positive/neutral/negative)
- Affected stock tag (clickable chip)
- Timestamp (relative: "5 min ago")

### Timer Component
- Fixed to top of user dashboard
- Large countdown format: "Market Closes In: 02:45:30"
- Color shift to warning tone when < 5 minutes
- Market status indicator (OPEN/CLOSED badge)

### Forms & Inputs
- Floating labels for text inputs
- Clear validation states (error borders, helper text)
- Disabled state with reduced opacity
- Icons inside inputs (search, currency symbols)

## Layout Patterns

### Login Page
- Centered card (max-w-md) on neutral background
- Logo at top
- Email/password fields stacked
- Full-width primary CTA
- No distracting elements

### User Dashboard
- Three-column layout for large screens (Stocks list | Detail view | News feed)
- Responsive collapse to single column on mobile
- Sticky timer bar at top
- Quick stats ribbon below timer (4 metrics in row)

### Stock Detail Page
- Two-column split: Chart/Info (left 2/3) | Order Form (right 1/3)
- Stock header with breadcrumb navigation
- Related news section below chart
- Sticky order form on scroll

### Admin Dashboard
- Four-quadrant layout for different control panels
- Each panel scrollable independently
- Large data table for rankings (full width at bottom)

### Portfolio View
- Summary cards at top (4-column grid: Funds | Invested | Unrealized P&L | Realized P&L)
- Holdings table below
- Tabbed sections: Holdings | Transactions | Performance

## Accessibility & Interactions

- Focus states: Prominent outline on all interactive elements
- Toast notifications for real-time updates (top-right position, auto-dismiss 5s)
- Loading spinners during API calls
- Empty states with helpful messaging
- Error boundaries with retry actions

## Animation Guidelines
**Minimal & Purposeful Only**:
- Number count-ups for P&L changes
- Smooth price updates (transition duration-300)
- Modal fade-in/out
- NO distracting scroll animations or excessive transitions

## Responsive Breakpoints
- Mobile: Stack all columns, full-width cards, bottom sheet modals
- Tablet: Two-column layouts, side drawers
- Desktop: Multi-column grids, sidebar navigation

## Icons
**Heroicons** (outline and solid) via CDN for:
- Trading actions (arrow-trending-up/down)
- Navigation (chart-bar, newspaper, wallet)
- Controls (play, pause, lock, unlock)
- Status indicators (check-circle, x-circle, clock)