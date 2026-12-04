import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import StudentForm from '../components/students/StudentForm';
import { studentApi, extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useStudentContext } from '../context/StudentContext';

export default function RegisterStudentPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { notifyDataChanged } = useStudentContext();

  const [nextId, setNextId] = useState('STU-2026-0001');
  const [submitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [serverMessage, setServerMessage] = useState('');

  const loadNextId = async () => {
    try {
      const id = await studentApi.getNextStudentId();
      setNextId(id);
    } catch {
      // keep fallback preview
    }
  };

  useEffect(() => {
    loadNextId();
  }, []);

  const handleCreate = async (formData, resetForm) => {
    try {
      setSubmitting(true);
      setServerErrors({});
      setServerMessage('');

      const res = await studentApi.createStudent(formData);
      toast.success(
        res.message || 'Student registered and saved to MySQL.',
        'Registration Complete'
      );
      notifyDataChanged();
      resetForm();
      await loadNextId();
      navigate(`/students/${res.data._id}`);
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to register student.');
      setServerErrors(parsed.errors);
      setServerMessage(parsed.message);
      toast.error(parsed.message, 'Registration Failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="btn-secondary py-2 text-xs"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
      </div>

      <StudentForm
        mode="create"
        generatedStudentId={nextId}
        onSubmit={handleCreate}
        submitting={submitting}
        serverErrors={serverErrors}
        serverMessage={serverMessage}
      />
    </div>
  );
}
