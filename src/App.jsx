import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import ErrorBoundary from './components/ErrorBoundary'
import { AuthProvider } from './context/AuthProvider'
import CheckIn from './pages/CheckIn'
import CreateGoal from './pages/CreateGoal'
import Dashboard from './pages/Dashboard'
import EditGoal from './pages/EditGoal'
import EditPlan from './pages/EditPlan'
import GoalDetails from './pages/GoalDetails'
import GroupDetails from './pages/GroupDetails'
import Guide from './pages/Guide'
import Groups from './pages/Groups'
import Me from './pages/Me'
import MyGoals from './pages/MyGoals'
import NewPlan from './pages/NewPlan'
import Periods from './pages/Periods'
import PlanDetails from './pages/PlanDetails'
import Planner from './pages/Planner'
import NotFound from './pages/NotFound'
import Review from './pages/Review'
import SignIn from './pages/SignIn'
import SignUp from './pages/SignUp'
import Timer from './pages/Timer'
import ProtectedRoute from './routes/ProtectedRoute'

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Layout route: every child below is protected and gets the navbar. */}
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="timer" element={<Timer />} />
              <Route path="guide" element={<Guide />} />
              <Route path="checkin" element={<CheckIn />} />
              <Route path="review" element={<Review />} />
              <Route path="planner" element={<Planner />} />
              <Route path="plans/new" element={<NewPlan />} />
              <Route path="plans/:planId" element={<PlanDetails />} />
              <Route path="plans/:planId/edit" element={<EditPlan />} />
              <Route path="me" element={<Me />} />
              <Route path="vision" element={<Navigate to="/goals?view=board" replace />} />
              <Route path="periods" element={<Periods />} />
              <Route path="goals" element={<MyGoals />} />
              <Route path="goals/new" element={<CreateGoal />} />
              {/* :goalId is a URL parameter, read with useParams(). */}
              <Route path="goals/:goalId" element={<GoalDetails />} />
              <Route path="goals/:goalId/edit" element={<EditGoal />} />
              <Route path="groups" element={<Groups />} />
              <Route path="groups/:groupId" element={<GroupDetails />} />
            </Route>

            <Route path="/signin" element={<SignIn />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  )
}

export default App
