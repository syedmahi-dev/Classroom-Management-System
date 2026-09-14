import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { TopBar } from '../TopBar'

describe('TopBar', () => {
  const mockUser = {
    id: 'user-1',
    name: 'Rafiq Islam',
    email: 'rafiq@example.edu',
    role: 'student'
  }

  it('renders standard user profile', () => {
    render(<TopBar user={mockUser} />)
    
    // Should show user initials image (name is URL-encoded in the dicebear URL)
    expect(screen.getByRole('img')).toHaveAttribute('src', expect.stringContaining('Rafiq%20Islam'))
    
    // Should NOT show CR badge
    expect(screen.queryByText('CR')).not.toBeInTheDocument()
  })

  it('renders CR badge for admin', () => {
    const adminUser = { ...mockUser, role: 'admin' }
    render(<TopBar user={adminUser} />)

    // Should show the CR Panel badge
    expect(screen.getByTestId('topbar-role-badge')).toHaveTextContent(/CR Panel/)
  })

  it('renders Super Admin badge for super_admin', () => {
    const saUser = { ...mockUser, role: 'super_admin' }
    render(<TopBar user={saUser} />)

    expect(screen.getByTestId('topbar-role-badge')).toHaveTextContent(/Super Admin/)
  })
})
