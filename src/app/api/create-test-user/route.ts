import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    // Create a test user using Supabase Admin Auth API
    const testEmail = 'test@example.com'
    const testPassword = 'testpassword123'
    
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: testEmail,
      password: testPassword,
      email_confirm: true
    })

    if (error) {
      console.error('Error creating test user:', error)
      return NextResponse.json(
        { error: 'Failed to create test user', details: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Test user created successfully',
      userId: data.user?.id,
      email: data.user?.email
    })
  } catch (error) {
    console.error('Create test user error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    // List existing users to find a test user
    const { data, error } = await supabaseAdmin.auth.admin.listUsers()

    if (error) {
      console.error('Error listing users:', error)
      return NextResponse.json(
        { error: 'Failed to list users', details: error.message },
        { status: 500 }
      )
    }

    const testUser = data.users.find(user => user.email === 'test@example.com')
    
    return NextResponse.json({
      success: true,
      message: 'Users retrieved successfully',
      totalUsers: data.users.length,
      testUser: testUser ? {
        id: testUser.id,
        email: testUser.email,
        created_at: testUser.created_at
      } : null,
      allUsers: data.users.map(user => ({
        id: user.id,
        email: user.email,
        created_at: user.created_at
      }))
    })
  } catch (error) {
    console.error('List users error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}