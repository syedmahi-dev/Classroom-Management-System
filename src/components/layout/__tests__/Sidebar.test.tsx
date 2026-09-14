import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { Sidebar } from '../Sidebar'

describe('Sidebar', () => {
  it('renders student navigation by default', () => {
    render(<Sidebar role="student" />)
    
    // Core student links should exist
    expect(screen.getByTestId('nav-Dashboard')).toBeInTheDocument()
    expect(screen.getByTestId('nav-Announcements')).toBeInTheDocument()
    expect(screen.getByTestId('nav-Class-Routine')).toBeInTheDocument()
    expect(screen.getByTestId('nav-Study-Groups')).toBeInTheDocument()
  })

  it('renders admin navigation when role is admin', () => {
    render(<Sidebar role="admin" />)
    
    // Admin tools should exist
    expect(screen.getByTestId('nav-Admin-Dashboard')).toBeInTheDocument()
    expect(screen.getByTestId('nav-Announcements')).toBeInTheDocument()
    expect(screen.getByTestId('nav-Manage-Exams')).toBeInTheDocument()
    
    // Super-admin only tools should be rendered but locked
    const usersLink = screen.getByTestId('nav-Users-&-Roles')
    expect(usersLink).toBeInTheDocument()
    expect(usersLink).toHaveAttribute('aria-disabled', 'true')
  })

  it('renders super_admin navigation with full access', () => {
    render(<Sidebar role="super_admin" />)
    
    // Admin tools
    expect(screen.getByTestId('nav-Admin-Dashboard')).toBeInTheDocument()
    
    // Super-admin tools should be fully accessible
    const usersLink = screen.getByTestId('nav-Users-&-Roles')
    expect(usersLink).toBeInTheDocument()
    expect(usersLink).not.toHaveAttribute('aria-disabled', 'true')
  })
})
