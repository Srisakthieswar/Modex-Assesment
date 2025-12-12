import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
import './index.css';

/* ---------------- NAVBAR ---------------- */
function Nav() {
  return (
    <nav className="bg-blue-600 text-white p-4 flex justify-between">
      <div className="font-bold">Smart Doctor Booking</div>
      <div className="space-x-4">
        <Link to="/" className="hover:underline">Home</Link>
        <Link to="/admin" className="hover:underline">Admin</Link>
        <Link to="/status" className="hover:underline">Check</Link>
      </div>
    </nav>
  );
}

/* ---------------- HOME ---------------- */
function Home() {
  const [slots, setSlots] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const navigate = useNavigate();

  React.useEffect(() => {
    setLoading(true);
    fetch('/api/slots')
      .then(r => r.json())
      .then(data => setSlots(data || []))
      .catch(() => setSlots([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">Available Slots</h1>
      {loading && <div>Loading slots...</div>}
      {!loading && slots.length === 0 && <div>No slots available.</div>}

      <div className="grid grid-cols-1 gap-4">
        {slots.map(slot => (
          <div key={slot.id} className="p-4 border rounded flex justify-between items-center">
            <div>
              <div className="font-medium">Doctor ID: {slot.doctor_id} — Slot #{slot.id}</div>
              <div className="text-sm">{new Date(slot.start_time).toLocaleString()} → {new Date(slot.end_time).toLocaleString()}</div>
              <div className="text-sm">Capacity: {slot.capacity}</div>
            </div>
            <button
              className="bg-green-600 text-white px-4 py-2 rounded"
              onClick={() => navigate(`/book/${slot.id}`)}>
              Book
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- ADMIN ---------------- */
function Admin() {
  const [doctorName, setDoctorName] = React.useState('');
  const [spec, setSpec] = React.useState('');
  const [slot, setSlot] = React.useState({ doctor_id: '', start_time: '', end_time: '', capacity: 1 });
  const [message, setMessage] = React.useState('');

  const createDoctor = async () => {
    const res = await fetch('/admin/doctors', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ name: doctorName, specialization: spec })
    });
    setMessage(JSON.stringify(await res.json(), null, 2));
  };

  const createSlot = async () => {
    const res = await fetch('/admin/slots', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(slot)
    });
    setMessage(JSON.stringify(await res.json(), null, 2));
  };

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h2 className="text-xl font-semibold">Admin Panel</h2>

      <h3 className="mt-4 font-medium">Create Doctor</h3>
      <input className="border p-2 w-full mt-2" placeholder="Name" value={doctorName} onChange={e=>setDoctorName(e.target.value)} />
      <input className="border p-2 w-full mt-2" placeholder="Specialization" value={spec} onChange={e=>setSpec(e.target.value)} />
      <button className="bg-blue-600 text-white px-4 py-2 rounded mt-2" onClick={createDoctor}>Create Doctor</button>

      <h3 className="mt-6 font-medium">Create Slot</h3>
      <input className="border p-2 w-full mt-2" placeholder="Doctor ID" onChange={e=>setSlot({...slot, doctor_id: +e.target.value})} />
      <input className="border p-2 w-full mt-2" placeholder="Start Time (ISO)" onChange={e=>setSlot({...slot, start_time: e.target.value})} />
      <input className="border p-2 w-full mt-2" placeholder="End Time (ISO)" onChange={e=>setSlot({...slot, end_time: e.target.value})} />
      <input className="border p-2 w-full mt-2" placeholder="Capacity" onChange={e=>setSlot({...slot, capacity: +e.target.value})} />
      <button className="bg-blue-600 text-white px-4 py-2 rounded mt-2" onClick={createSlot}>Create Slot</button>

      {message && <pre className="mt-4 p-3 bg-gray-100 rounded">{message}</pre>}
    </div>
  );
}

/* ---------------- BOOK PAGE ---------------- */
function Book() {
  const { id } = useParams();
  const [name, setName] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [res, setRes] = React.useState(null);

  const book = async () => {
    const r = await fetch('/appointments', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ slotId: +id, patient: { name, phone } })
    });
    setRes(await r.json());
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h2 className="text-xl font-semibold">Book Slot #{id}</h2>
      <input className="border p-2 w-full mt-2" placeholder="Name" onChange={e=>setName(e.target.value)} />
      <input className="border p-2 w-full mt-2" placeholder="Phone" onChange={e=>setPhone(e.target.value)} />
      <button className="mt-4 bg-green-600 text-white px-4 py-2 rounded" onClick={book}>Book</button>
      {res && <pre className="mt-4 bg-gray-100 p-4 rounded">{JSON.stringify(res, null, 2)}</pre>}
    </div>
  );
}

/* ---------------- CHECK PAGE ---------------- */
function Status() {
  const [id, setId] = React.useState('');
  const [res, setRes] = React.useState(null);

  const check = async () => {
    const r = await fetch(`/appointments/${id}`);
    setRes(await r.json());
  };

  return (
    <div className="p-6 max-w-md mx-auto">
      <h2 className="text-xl font-semibold">Check Appointment</h2>
      <input className="border p-2 w-full mt-2" placeholder="Appointment ID" onChange={e=>setId(e.target.value)} />
      <button className="mt-4 bg-indigo-600 text-white px-4 py-2 rounded" onClick={check}>Check</button>
      {res && <pre className="mt-4 bg-gray-100 p-4 rounded">{JSON.stringify(res, null, 2)}</pre>}
    </div>
  );
}

/* ---------------- APP ---------------- */
function App() {
  return (
    <Router>
      <Nav />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/book/:id" element={<Book />} />
        <Route path="/status" element={<Status />} />
      </Routes>
    </Router>
  );
}

createRoot(document.getElementById('root')).render(<App />);
