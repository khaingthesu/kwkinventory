import { onAuthStateChanged, signOut } from 'firebase/auth'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Container, Nav, Navbar } from 'react-bootstrap'
import { Link, NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { UnsavedChangesContext } from './lib/unsavedChangesContext.js'
import { auth } from '../firebase.js'
import './App.css'
import Belts from './components/belts.jsx'
import GearLog from './components/GearLog.jsx'
import Gi from './components/Gi.jsx'
import InventoryLayout from './components/InventoryLayout.jsx'
import LabelBelts from './components/LabelBelts.jsx'
import OrderingList from './components/OrderingList.jsx'
import SignIn from './components/SignIn.jsx'
import Students from './components/Students.jsx'
import UnlabelledBelts from './components/UnlabelledBelts.jsx'

function App() {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authError, setAuthError] = useState('')
  const [signingOut, setSigningOut] = useState(false)
  const leaveGuard = useRef(null)
  const registerLeaveGuard = useCallback((guard) => { leaveGuard.current = guard }, [])

  useEffect(() => onAuthStateChanged(auth, (currentUser) => {
    setUser(currentUser)
    setAuthLoading(false)
    setAuthError('')
  }, () => {
    setUser(null)
    setAuthLoading(false)
    setAuthError('Unable to check your session. Please reload and try again.')
  }), [])

  async function handleSignOut() {
    setSigningOut(true)
    setAuthError('')
    try {
      await signOut(auth)
    } catch {
      setAuthError('Unable to sign out. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <UnsavedChangesContext.Provider value={registerLeaveGuard}>
      <Navbar expand="lg" collapseOnSelect className="app-navbar">
        <Container>
          <Navbar.Brand as={Link} to="/" className="d-flex flex-column">
            <span>Ken Wa Kan</span>
            <small className="text-body-secondary fs-6">Inventory App</small>
          </Navbar.Brand>
          {user && !authLoading && <>
            <Navbar.Toggle aria-controls="main-nav" />
            <Navbar.Collapse id="main-nav">
              <Nav className="ms-auto">
                <Nav.Link as={NavLink} end eventKey="/" to="/">Belts</Nav.Link>
                <Nav.Link as={NavLink} eventKey="/students" to="/students">Students</Nav.Link>
                <Nav.Link as={NavLink} eventKey="/unlabelled" to="/unlabelled">Unlabelled belt</Nav.Link>
                <Nav.Link as={NavLink} eventKey="/to-label" to="/to-label">To label name &amp; put in girls room</Nav.Link>
                <Nav.Link as={NavLink} eventKey="/gi" to="/gi">Gi Log</Nav.Link>
                <Nav.Link as={NavLink} eventKey="/gear-log" to="/gear-log">Gear log</Nav.Link>
                <Nav.Link as={NavLink} eventKey="/ordering" to="/ordering">Ordering List</Nav.Link>
                <Nav.Link as="button" type="button" onClick={() => {
                  if (leaveGuard.current) leaveGuard.current(handleSignOut)
                  else handleSignOut()
                }} disabled={signingOut}>
                  {signingOut ? 'Signing out…' : 'Sign out'}
                </Nav.Link>
              </Nav>
            </Navbar.Collapse>
          </>}
        </Container>
      </Navbar>
      <Container as="main" className="app-main">
        {authError && <Alert variant="danger" role="alert">{authError}</Alert>}
        {authLoading ? <p role="status">Loading your session…</p> : (
          <Routes>
            <Route path="/signin" element={user ? <Navigate to="/" replace /> : <SignIn />} />
            <Route path="/gear-log" element={user ? <GearLog key={user.uid} /> : <Navigate to="/signin" replace />} />
            <Route element={user ? <InventoryLayout key={user.uid} /> : <Navigate to="/signin" replace />}>
              <Route path="/" element={<Belts />} />
              <Route path="/belts" element={<Navigate to="/" replace />} />
              <Route path="/students" element={<Students />} />
              <Route path="/unlabelled" element={<UnlabelledBelts />} />
              <Route path="/to-label" element={<LabelBelts />} />
              <Route path="/gi" element={<Gi />} />
              <Route path="/ordering" element={<OrderingList />} />
              <Route path="/promotions" element={<Navigate to="/" replace />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </Container>
    </UnsavedChangesContext.Provider>
  )
}

export default App
