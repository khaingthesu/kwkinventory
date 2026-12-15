import { signInWithEmailAndPassword } from 'firebase/auth'
import { useState } from 'react'
import { Alert, Button, Form } from 'react-bootstrap'
import { auth } from '../../firebase.js'

const signInErrors = {
'auth/invalid-credential': 'The email or password is incorrect.',
'auth/invalid-login-credentials': 'The email or password is incorrect.',
'auth/user-not-found': 'The email or password is incorrect.',
'auth/wrong-password': 'The email or password is incorrect.',
'auth/invalid-email': 'Enter a valid email address.',
'auth/user-disabled': 'This account is disabled. Please contact your administrator.',
'auth/too-many-requests': 'Too many attempts. Please wait and try again later.',
'auth/network-request-failed': 'Check your internet connection and try again.',
'auth/operation-not-allowed': 'Email and password sign-in is not enabled. Please contact your administrator.',
}

function SignIn() {
 //first define the state variables for email, password, error message, and submitting status
const [email, setEmail] = useState('')
const [password, setPassword] = useState('')
const [error, setError] = useState('')
const [submitting, setSubmitting] = useState(false)

async function handleSubmit(event) {
event.preventDefault()
if (submitting) return
setError('')
setSubmitting(true)
try {
    await signInWithEmailAndPassword(auth, email.trim(), password)
} catch (err) {
    setError(signInErrors[err.code] || 'Unable to sign in. Please try again.')
} finally {
    setSubmitting(false)
}
}

return (
<section className="signin-card" aria-labelledby="signin-heading">
    <span className="eyebrow">KEN WA KAN INVENTORY</span>
    <h1 id="signin-heading">Welcome back.</h1>
    {error && <Alert variant="danger" role="alert">{error}</Alert>}
    <Form onSubmit={handleSubmit} aria-busy={submitting}>
    <Form.Group controlId="signin-email" className="mb-3">
        <Form.Label>Email address</Form.Label>
        <Form.Control type="email" name="email" autoComplete="username" required
        value={email} onChange={(event) => setEmail(event.target.value)} disabled={submitting} />
    </Form.Group>
    <Form.Group controlId="signin-password" className="mb-4">
        <Form.Label>Password</Form.Label>
        <Form.Control type="password" name="password" autoComplete="current-password" required
        value={password} onChange={(event) => setPassword(event.target.value)} disabled={submitting} />
    </Form.Group>
    <Button type="submit" className="signin-button w-100" disabled={submitting}>
        {submitting ? 'Signing in…' : 'Sign in'}
    </Button>
    {submitting && <span className="visually-hidden" role="status">Signing in…</span>}
    </Form>
    
</section>
)
}

export default SignIn
