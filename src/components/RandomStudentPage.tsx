import { useEffect, useRef, useState } from "react";
import studentsData from "../data/students.json";
import type { RawStudent, Student } from "../types/student";
import "./RandomStudentPage.css";

const LOCAL_STORAGE_KEY = "random-students-with-stats";

function initializeStudents(rawStudents: RawStudent[]): Student[] {
  return rawStudents.map((s) => ({
    ...s,
    participationCount: 0,
    refusedCount: 0,
  }));
}

function computeWeights(students: Student[]): number[] {
  if (students.length === 0) return [];

  const maxParticipation = Math.max(
    ...students.map((s) => s.participationCount)
  );

  return students.map((s) => {
    const base = maxParticipation - s.participationCount + 1;
    const refusalBonus = s.refusedCount * 3;
    return base + refusalBonus;
  });
}

function pickWeightedRandomStudent(students: Student[]): Student | null {
  if (students.length === 0) return null;

  const weights = computeWeights(students);
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);

  const r = Math.random() * totalWeight;
  let cumulative = 0;

  for (let i = 0; i < students.length; i++) {
    cumulative += weights[i];
    if (r < cumulative) {
      return students[i];
    }
  }

  return students[students.length - 1];
}

export default function RandomStudentPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [currentCandidate, setCurrentCandidate] = useState<Student | null>(
    null
  );
  const [isSpinning, setIsSpinning] = useState(false);

  const spinIntervalRef = useRef<number | null>(null);

  const [volunteerCandidate, setVolunteerCandidate] = useState<Student | null>(
    null
  );
  const [isVolunteerModalOpen, setIsVolunteerModalOpen] = useState(false);

  // INIT : localStorage
  useEffect(() => {
    const stored = localStorage.getItem(LOCAL_STORAGE_KEY);

    if (stored) {
      try {
        const parsed: Student[] = JSON.parse(stored);
        setStudents(parsed);
        setCurrentCandidate(parsed[0] ?? null);
        return;
      } catch (e) {
        console.error(
          "Erreur de parsing du localStorage, on repart du JSON",
          e
        );
      }
    }

    const initial = initializeStudents(studentsData as RawStudent[]);
    setStudents(initial);
    setCurrentCandidate(initial[0] ?? null);
  }, []);

  // Sauvegarde dans le localStorage
  useEffect(() => {
    if (students.length > 0) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(students));
    }
  }, [students]);

  // Nettoyage si le composant est démonté pendant une rotation
  useEffect(() => {
    return () => {
      if (spinIntervalRef.current !== null) {
        window.clearInterval(spinIntervalRef.current);
      }
    };
  }, []);

  function startRoulette(finalStudent: Student | null) {
    if (!students.length || isSpinning) return;

    setIsSpinning(true);
    setSelectedStudent(null);

    if (spinIntervalRef.current !== null) {
      window.clearInterval(spinIntervalRef.current);
    }

    let index = 0;
    const intervalId = window.setInterval(() => {
      setCurrentCandidate(students[index % students.length]);
      index++;
    }, 100);
    spinIntervalRef.current = intervalId as unknown as number;

    setTimeout(() => {
      if (spinIntervalRef.current !== null) {
        window.clearInterval(spinIntervalRef.current);
        spinIntervalRef.current = null;
      }
      setIsSpinning(false);

      if (finalStudent) {
        setCurrentCandidate(finalStudent);
        setSelectedStudent(finalStudent);
      }
    }, 2000);
  }

  function handleDraw() {
    const student = pickWeightedRandomStudent(students);
    startRoulette(student);
  }

  function handleAccept() {
    if (!selectedStudent) return;

    setStudents((prev) =>
      prev.map((s) =>
        s.id === selectedStudent.id
          ? { ...s, participationCount: s.participationCount + 1 }
          : s
      )
    );

    setSelectedStudent(null);
  }

  function handleRefuse() {
    if (!selectedStudent) return;

    setStudents((prev) => {
      const updated = prev.map((s) =>
        s.id === selectedStudent.id
          ? { ...s, refusedCount: s.refusedCount + 1 }
          : s
      );

      const nextStudent = pickWeightedRandomStudent(updated);
      startRoulette(nextStudent);

      return updated;
    });
  }

  function handleResetStats() {
    const reset = students.map((s) => ({
      ...s,
      participationCount: 0,
      refusedCount: 0,
    }));
    setStudents(reset);
    setSelectedStudent(null);
    setCurrentCandidate(reset[0] ?? null);
  }

  const weights = computeWeights(students);
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);

  function handleStudentClick(student: Student) {
    // On évite de casser l'animation si la roue tourne
    if (isSpinning) return;

    setVolunteerCandidate(student);
    setIsVolunteerModalOpen(true);
  }

  function handleConfirmVolunteer() {
    if (!volunteerCandidate) return;

    setStudents((prev) =>
      prev.map((s) =>
        s.id === volunteerCandidate.id
          ? { ...s, participationCount: s.participationCount + 1 }
          : s
      )
    );

    // Optionnel : on peut aussi le considérer comme "sélectionné"
    // setSelectedStudent(volunteerCandidate);

    setVolunteerCandidate(null);
    setIsVolunteerModalOpen(false);
  }

  function handleCancelVolunteer() {
    setVolunteerCandidate(null);
    setIsVolunteerModalOpen(false);
  }

  return (
    <div className="random-student-page">
      <div className="random-student-header">
        <h1 className="random-student-title">La roue de la correction 🎲</h1>

        <div className="random-student-buttons">
          <button
            className="btn btn-primary"
            onClick={handleDraw}
            disabled={isSpinning || students.length === 0}
          >
            Tirer au sort
          </button>

          <button
            className="btn btn-secondary"
            onClick={handleResetStats}
            disabled={isSpinning || students.length === 0}
          >
            Réinitialiser les stats
          </button>
        </div>
      </div>

      <div className="spinner-area">
        <div className="spinner-label">
          {isSpinning
            ? "Roulette en cours..."
            : selectedStudent
            ? "Élève tiré au sort"
            : "Prêt à lancer la roulette"}
        </div>

        {currentCandidate && (
          <div className="spinner-card">
            {(isSpinning || selectedStudent) && (
              <>
                <div className="spinner-name">{currentCandidate.name}</div>
                <div
                  className={"spinner-avatar " + (isSpinning ? "spinning" : "")}
                >
                  {currentCandidate.name.charAt(0).toUpperCase()}
                </div>
              </>
            )}

            <div className="spinner-status">
              {isSpinning
                ? "On fait défiler les élèves..."
                : selectedStudent
                ? "L'élu du jour"
                : "Clique sur « Tirer au sort » pour commencer"}
            </div>

            {selectedStudent && selectedStudent.id === currentCandidate.id && (
              <div
                style={{ marginTop: "0.75rem", display: "flex", gap: "0.5rem" }}
              >
                <button
                  className="btn btn-primary"
                  onClick={handleAccept}
                  disabled={isSpinning}
                >
                  J'accepte le défi 🎉
                </button>
                <button
                  className="btn btn-danger"
                  onClick={handleRefuse}
                  disabled={isSpinning}
                >
                  Not today 🙈
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="student-strip-container">
        <div className="student-strip-title">
          Probabilités actuelles (pondération passages + refus)
        </div>
        <div className="student-strip">
          {students.map((s, index) => {
            const weight = weights[index] ?? 0;
            const prob = totalWeight > 0 ? (weight / totalWeight) * 100 : 0;

            const isSelected = selectedStudent?.id === s.id;

            return (
              <div
                key={s.id}
                className={"student-card" + (isSelected ? " selected" : "")}
                onClick={() => handleStudentClick(s)}
              >
                <div className={"student-avatar color-" + (index % 10)}>
                  {s.name.charAt(0).toUpperCase()}
                </div>
                <div className="student-name">{s.name}</div>
                <div className="student-prob">
                  {prob.toFixed(1)} % de chances
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {isVolunteerModalOpen && volunteerCandidate && (
        <div className="modal-backdrop">
          <div className="modal">
            <p className="modal-text">
              {volunteerCandidate.name} se porte volontaire pour corriger cet
              exercice ?
            </p>
            <div className="modal-buttons">
              <button
                className="btn btn-primary"
                onClick={handleConfirmVolunteer}
              >
                Oui, je participe 🙋‍♀️
              </button>
              <button
                className="btn btn-secondary"
                onClick={handleCancelVolunteer}
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
