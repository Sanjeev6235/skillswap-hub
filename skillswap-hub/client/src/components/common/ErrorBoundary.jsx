import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) { return { error } }

  componentDidCatch(error, info) { console.error('UI error:', error, info) }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="card p-8 max-w-md text-center">
          <div className="text-5xl mb-4">😵</div>
          <h2 className="font-display text-xl font-bold mb-2">Something went wrong</h2>
          <p className="text-zinc-400 text-sm mb-6">An unexpected error occurred while rendering this page.</p>
          <div className="flex gap-3 justify-center">
            <button className="btn-secondary" onClick={() => this.setState({ error: null })}>Try again</button>
            <button className="btn-primary" onClick={() => { window.location.href = '/dashboard' }}>Go to dashboard</button>
          </div>
        </div>
      </div>
    )
  }
}
