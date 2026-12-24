import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { auth, db } from "../firebase";
const ROSE = "#C75F71";
const BLUSH = "#F0B8B8";
const SAGE = "#A2AE9D";
const BROWN = "#54463A";
const BG = "#FBF4F2"; 
const WHITE = "#FFFFFF";

type Question = {
  question: string;
  options: string[];
  correctIndex: number; 
};

type TestData = {
  id: string;
  title: string;
  seconds: number;
  questions: Question[];
  code?: string;
  owner?: string;
};

type CreatedTest = {
  code: string;
  title: string;
  seconds: number;
  questions: Question[];
  createdAt: number;
};

type Attempt = {
  id: string;
  title: string;
  score: number;
  total: number;
  date: string;
  answers: (number | null)[];
  questions: Question[];
  timedOut: boolean;
  createdAt?: number;
  testCode?: string;
  testOwner?: string;
  studentName?: string;
};

type ScreenName =
  | "login"
  | "home"
  | "categories"
  | "myTests"
  | "createTest"
  | "testCreated"
  | "results"
  | "history"
  | "quiz"
  | "result";

function q(question: string, options: string[], correctIndex: number): Question {
  return { question, options, correctIndex };
}

const CATEGORIES: { id: string; title: string; icon: string; color: string; questions: Question[] }[] = [
  {
    id: "c-cpp",
    title: "C, C++",
    icon: "💻",
    color: ROSE,
    questions: [
      q("Which header file is needed for printf() in C?", ["stdio.h", "conio.h", "stdlib.h", "string.h"], 0),
      q("What is the typical size of an int on a 32-bit system?", ["1 byte", "2 bytes", "4 bytes", "8 bytes"], 2),
      q("Which operator accesses a structure member through a pointer?", [".", "->", "::", "&"], 1),
      q("Which concept is supported in C++ but not in C?", ["Functions", "Pointers", "Classes", "Arrays"], 2),
      q("What is the value of 5 / 2 when both are int?", ["2.5", "2", "3", "0"], 1),
      q("Which keyword allocates memory dynamically in C++?", ["alloc", "new", "create", "make"], 1),
      q("Array indexing in C starts from?", ["1", "-1", "0", "Any number"], 2),
      q("Which loop always runs at least once?", ["for", "while", "do-while", "foreach"], 2),
      q("What does &x give in C?", ["Value of x", "Address of x", "Size of x", "Type of x"], 1),
      q("Which function releases memory allocated by malloc()?", ["delete()", "remove()", "free()", "clear()"], 2),
    ],
  },
  {
    id: "ds",
    title: "Data Structures",
    icon: "🌳",
    color: SAGE,
    questions: [
      q("Which data structure follows LIFO?", ["Queue", "Stack", "Array", "Graph"], 1),
      q("Worst-case time complexity of binary search?", ["O(n)", "O(1)", "O(log n)", "O(n log n)"], 2),
      q("Which data structure follows FIFO?", ["Stack", "Tree", "Queue", "Heap"], 2),
      q("Which traversal of a BST gives sorted order?", ["Preorder", "Inorder", "Postorder", "Level order"], 1),
      q("Average time to search in a hash table?", ["O(1)", "O(n)", "O(log n)", "O(n²)"], 0),
      q("A tree with n nodes has how many edges?", ["n", "n + 1", "n - 1", "2n"], 2),
      q("Which data structure does BFS use?", ["Stack", "Queue", "Heap", "Array only"], 1),
      q("Worst-case time complexity of bubble sort?", ["O(n)", "O(log n)", "O(n log n)", "O(n²)"], 3),
      q("Main advantage of a linked list over an array?", ["Faster indexing", "Less memory per item", "Easy insertion and deletion", "Cache friendly"], 2),
      q("In a min-heap, the smallest element is at the?", ["Leaf", "Root", "Middle", "Last level"], 1),
    ],
  },
  {
    id: "iot",
    title: "IoT",
    icon: "📡",
    color: BLUSH,
    questions: [
      q("IoT stands for?", ["Internet of Things", "Input of Technology", "Internet of Tools", "Integrated Online Things"], 0),
      q("Which is a single-board computer popular in IoT?", ["Raspberry Pi", "Pentium", "Ryzen", "Xeon"], 0),
      q("Which protocol is a lightweight publish/subscribe protocol for IoT?", ["FTP", "SMTP", "MQTT", "POP3"], 2),
      q("DHT11 is a sensor for?", ["Light and sound", "Temperature and humidity", "Motion", "Gas"], 1),
      q("Which board has built-in Wi-Fi?", ["Arduino Uno", "ESP32", "ATmega328", "555 Timer"], 1),
      q("A component that performs a physical action (like moving a motor) is a?", ["Sensor", "Actuator", "Router", "Gateway"], 1),
      q("Which sensor detects human motion using infrared?", ["LDR", "PIR", "Ultrasonic", "Thermistor"], 1),
      q("Which IoT layer collects data from the physical world?", ["Application layer", "Network layer", "Perception layer", "Cloud layer"], 2),
      q("Which technology suits low-power short-range wearables?", ["Bluetooth Low Energy", "Ethernet", "Optical fibre", "Satellite"], 0),
      q("Arduino programs are written in a language based on?", ["Python", "C/C++", "Java", "PHP"], 1),
    ],
  },
  {
    id: "ai",
    title: "Basic AI",
    icon: "🤖",
    color: ROSE,
    questions: [
      q("Who coined the term 'Artificial Intelligence'?", ["Alan Turing", "John McCarthy", "Bill Gates", "Tim Berners-Lee"], 1),
      q("Learning from labelled data is called?", ["Supervised learning", "Unsupervised learning", "Reinforcement learning", "Transfer only"], 0),
      q("Which algorithm is used for clustering?", ["Linear Regression", "K-Means", "Naive Bayes", "Decision Tree"], 1),
      q("The Turing Test checks a machine's ability to?", ["Compute fast", "Store data", "Show human-like intelligence", "Play chess"], 2),
      q("The basic unit of a neural network is a?", ["Gate", "Neuron", "Register", "Packet"], 1),
      q("Which of these is a classification task?", ["Spam detection", "Predicting house price", "Grouping customers", "Compressing images"], 0),
      q("Overfitting means the model?", ["Is too simple", "Works well on training data but poorly on new data", "Cannot train", "Has no data"], 1),
      q("Which is an NLP application?", ["Machine translation", "Face unlock", "Self-driving steering", "Fingerprint scan"], 0),
      q("Which of these is an activation function?", ["ReLU", "HTTP", "SQL", "RAM"], 0),
      q("Reinforcement learning learns using?", ["Labels only", "Rewards and penalties", "Clusters", "Fixed rules"], 1),
    ],
  },
  {
    id: "maths",
    title: "Engineering Maths",
    icon: "➗",
    color: SAGE,
    questions: [
      q("d/dx (sin x) = ?", ["cos x", "-cos x", "-sin x", "tan x"], 0),
      q("∫ 2x dx = ?", ["x + C", "x² + C", "2x² + C", "2 + C"], 1),
      q("Determinant of [[1, 2], [3, 4]] is?", ["10", "-2", "2", "-10"], 1),
      q("Eigenvalues of [[2, 0], [0, 3]] are?", ["2 and 3", "0 and 5", "1 and 6", "2 and 2"], 0),
      q("Laplace transform of 1 is?", ["s", "1/s", "1/s²", "e^s"], 1),
      q("The value of e^(iπ) is?", ["1", "0", "-1", "i"], 2),
      q("Mean of 2, 4, 6, 8 is?", ["4", "5", "6", "20"], 1),
      q("lim (x→0) sin x / x = ?", ["0", "∞", "1", "Does not exist"], 2),
      q("Rank of the 3×3 identity matrix is?", ["1", "2", "3", "0"], 2),
      q("Order of the equation d²y/dx² + y = 0 is?", ["1", "2", "0", "3"], 1),
    ],
  },
];

const CATEGORY_SECONDS = 600; // 10 minutes for 10 questions
// ---------------------------------------------------------------------
// Firestore helpers
// ---------------------------------------------------------------------

// Waits at most `ms` milliseconds so the app never hangs on a bad network.
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

type Category = {
  id: string;
  title: string;
  icon: string;
  color: string;
  seconds: number;
  questions: Question[];
};

// Built-in copy of the questions, used when Firebase cannot be reached.
const BUILTIN_CATEGORIES: Category[] = CATEGORIES.map((c) => ({
  id: c.id,
  title: c.title,
  icon: c.icon,
  color: c.color,
  seconds: CATEGORY_SECONDS,
  questions: c.questions,
}));

function isValidQuestion(x: any): x is Question {
  return (
    x &&
    typeof x.question === "string" &&
    Array.isArray(x.options) &&
    x.options.length >= 2 &&
    typeof x.correctIndex === "number" &&
    x.correctIndex >= 0 &&
    x.correctIndex < x.options.length
  );
}

// Reads the "quizzes" collection (one document per category).
async function fetchCategories(): Promise<{ categories: Category[]; isEmpty: boolean }> {
  const snap = await withTimeout(getDocs(collection(db, "quizzes")), 25000);
  const list: Category[] = [];

  snap.forEach((d) => {
    const data: any = d.data();
    if (!Array.isArray(data.questions)) return;
    const questions = data.questions.filter(isValidQuestion);
    if (questions.length === 0) return;

    const builtIn = CATEGORIES.find((c) => c.id === d.id);
    list.push({
      id: d.id,
      title: typeof data.title === "string" ? data.title : d.id,
      icon: builtIn ? builtIn.icon : "📚",
      color: builtIn ? builtIn.color : ROSE,
      seconds: typeof data.duration === "number" ? data.duration : CATEGORY_SECONDS,
      questions: questions,
    });
  });

  // keep the same order as the built-in list
  const position = (id: string) => {
    const i = CATEGORIES.findIndex((c) => c.id === id);
    return i === -1 ? 999 : i;
  };
  list.sort((a, b) => position(a.id) - position(b.id));

  return { categories: list, isEmpty: snap.empty };
}

// Uploads the built-in questions. Runs only when the "quizzes" collection is empty.
async function seedQuizzes() {
  const batch = writeBatch(db);
  CATEGORIES.forEach((category) => {
    batch.set(doc(db, "quizzes", category.id), {
      id: category.id,
      title: category.title,
      questions: category.questions,
      totalQuestions: category.questions.length,
      duration: CATEGORY_SECONDS,
      isActive: true,
    });
  });
  await withTimeout(batch.commit(), 30000);
}

// Saves one finished attempt in the "attempts" collection.
async function saveAttempt(attempt: Attempt, uid: string, name: string) {
  await withTimeout(
    addDoc(collection(db, "attempts"), {
      student: uid,
      studentName: name,
      title: attempt.title,
      score: attempt.score,
      total: attempt.total,
      date: attempt.date,
      createdAt: Date.now(),
      timedOut: attempt.timedOut,
      answers: attempt.answers,
      questions: attempt.questions,
      testCode: attempt.testCode ?? "",
      testOwner: attempt.testOwner ?? "",
    }),
    30000
  );
}

function attemptFromDoc(d: any): Attempt | null {
  const x: any = d.data();
  if (!Array.isArray(x.questions) || !Array.isArray(x.answers)) return null;
  return {
    id: d.id,
    title: typeof x.title === "string" ? x.title : "Test",
    score: typeof x.score === "number" ? x.score : 0,
    total: typeof x.total === "number" ? x.total : x.questions.length,
    date: typeof x.date === "string" ? x.date : "",
    answers: x.answers,
    questions: x.questions,
    timedOut: x.timedOut === true,
    createdAt: typeof x.createdAt === "number" ? x.createdAt : 0,
    testCode: typeof x.testCode === "string" ? x.testCode : "",
    testOwner: typeof x.testOwner === "string" ? x.testOwner : "",
    studentName: typeof x.studentName === "string" ? x.studentName : "",
  };
}

// Reads all attempts of one student, newest first.
async function fetchAttempts(uid: string): Promise<Attempt[]> {
  const snap = await withTimeout(
    getDocs(query(collection(db, "attempts"), where("student", "==", uid))),
    25000
  );
  const list: Attempt[] = [];
  snap.forEach((d) => {
    const a = attemptFromDoc(d);
    if (a) list.push(a);
  });
  list.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  return list;
}

// Reads the attempts made by other people on a test created by this user.
async function fetchResults(code: string, ownerUid: string): Promise<Attempt[]> {
  const snap = await withTimeout(
    getDocs(
      query(
        collection(db, "attempts"),
        where("testCode", "==", code),
        where("testOwner", "==", ownerUid)
      )
    ),
    25000
  );
  const list: Attempt[] = [];
  snap.forEach((d) => {
    const a = attemptFromDoc(d);
    if (a) list.push(a);
  });
  return list;
}

// ---------- tests created by users (anyone can create and share) ----------
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I to avoid mix-ups

function randomCode() {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARS.charAt(Math.floor(Math.random() * CODE_CHARS.length));
  }
  return code;
}

// Saves a new test; the 6-character code is the document id.
async function createTestInFirestore(input: {
  title: string;
  seconds: number;
  questions: Question[];
  uid: string;
  name: string;
}): Promise<string> {
  for (let tries = 0; tries < 5; tries++) {
    const code = randomCode();
    const ref = doc(db, "tests", code);
    const existing = await withTimeout(getDoc(ref), 20000);
    if (existing.exists()) continue;
    await withTimeout(
      setDoc(ref, {
        code: code,
        title: input.title,
        seconds: input.seconds,
        questions: input.questions,
        createdBy: input.uid,
        creatorName: input.name,
        createdAt: Date.now(),
      }),
      30000
    );
    return code;
  }
  throw new Error("Could not create a unique code");
}

// Finds a test from its code. Returns null when there is no such test.
async function fetchTestByCode(code: string): Promise<TestData | null> {
  const snap = await withTimeout(getDoc(doc(db, "tests", code)), 20000);
  if (!snap.exists()) return null;
  const x: any = snap.data();
  const questions: Question[] = Array.isArray(x.questions) ? x.questions.filter(isValidQuestion) : [];
  if (questions.length === 0) return null;
  return {
    id: code,
    code: code,
    owner: typeof x.createdBy === "string" ? x.createdBy : "",
    title: typeof x.title === "string" ? x.title : "Shared test",
    seconds: typeof x.seconds === "number" ? x.seconds : CATEGORY_SECONDS,
    questions: questions,
  };
}

// Tests created by this user, newest first.
async function fetchMyCreatedTests(uid: string): Promise<CreatedTest[]> {
  const snap = await withTimeout(
    getDocs(query(collection(db, "tests"), where("createdBy", "==", uid))),
    25000
  );
  const list: CreatedTest[] = [];
  snap.forEach((d) => {
    const x: any = d.data();
    if (!Array.isArray(x.questions)) return;
    list.push({
      code: d.id,
      title: typeof x.title === "string" ? x.title : "Test",
      seconds: typeof x.seconds === "number" ? x.seconds : CATEGORY_SECONDS,
      questions: x.questions,
      createdAt: typeof x.createdAt === "number" ? x.createdAt : 0,
    });
  });
  list.sort((a, b) => b.createdAt - a.createdAt);
  return list;
}

function rollToEmail(roll: string) {
  return roll.trim().toLowerCase() + "@quizapp.com";
}

function authErrorMessage(error: any): string {
  const code = error && error.code ? String(error.code) : "";
  if (code === "auth/email-already-in-use") return "This roll number is already registered. Please log in.";
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found")
    return "Wrong roll number or password.";
  if (code === "auth/weak-password") return "Password must be at least 6 characters.";
  if (code === "auth/invalid-email") return "Roll number can use only letters, numbers, dot, dash and underscore.";
  if (code === "auth/network-request-failed") return "No internet connection. Try again.";
  if (code === "auth/operation-not-allowed") return "Email/Password login is not enabled in Firebase Authentication.";
  if (code === "auth/too-many-requests") return "Too many attempts. Wait a minute and try again.";
  return "Something went wrong. Please try again.";
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}
function MenuCard(props: {
  icon: string;
  title: string;
  subtitle?: string;
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={props.onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={[styles.iconBox, { backgroundColor: props.color }]}>
        <Text style={styles.iconText}>{props.icon}</Text>
      </View>
      <View style={styles.cardTextWrap}>
        <Text style={styles.cardTitle}>{props.title}</Text>
        {props.subtitle ? <Text style={styles.cardSub}>{props.subtitle}</Text> : null}
      </View>
    </Pressable>
  );
}

function PrimaryButton(props: { title: string; onPress: () => void; color?: string; disabled?: boolean }) {
  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: props.color ?? ROSE },
        props.disabled && styles.btnDisabled,
        pressed && styles.cardPressed,
      ]}
    >
      <Text style={styles.btnText}>{props.title}</Text>
    </Pressable>
  );
}

function Header(props: { title: string; onBack?: () => void }) {
  return (
    <View style={styles.header}>
      {props.onBack ? (
        <Pressable onPress={props.onBack} style={styles.backBtn}>
          <Text style={styles.backText}>‹ Back</Text>
        </Pressable>
      ) : null}
      <Text style={styles.headerTitle}>{props.title}</Text>
    </View>
  );
}

export default function HomeScreen() {
  const [screen, setScreen] = useState<ScreenName>("login");

  // login
  const [rollNo, setRollNo] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [studentName, setStudentName] = useState("");
  const [userId, setUserId] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  // join a test with a code
  const [joinCode, setJoinCode] = useState("");
  const [joinError, setJoinError] = useState("");
  const [joinBusy, setJoinBusy] = useState(false);

  // tests I created
  const [myCreated, setMyCreated] = useState<CreatedTest[]>([]);
  const [myCreatedLoading, setMyCreatedLoading] = useState(false);
  const [myCreatedError, setMyCreatedError] = useState(false);

  // create-test form
  const [newTitle, setNewTitle] = useState("");
  const [newMinutes, setNewMinutes] = useState("10");
  const [newQuestions, setNewQuestions] = useState<Question[]>([]);
  const [qText, setQText] = useState("");
  const [qOptions, setQOptions] = useState<string[]>(["", "", "", ""]);
  const [qCorrect, setQCorrect] = useState(0);
  const [createError, setCreateError] = useState("");
  const [createBusy, setCreateBusy] = useState(false);
  const [createdCode, setCreatedCode] = useState("");
  const [createdTitle, setCreatedTitle] = useState("");

  // results of one of my tests
  const [resultsFor, setResultsFor] = useState<CreatedTest | null>(null);
  const [results, setResults] = useState<Attempt[]>([]);
  const [resultsLoading, setResultsLoading] = useState(false);

  // quiz
  const [activeTest, setActiveTest] = useState<TestData | null>(null);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [lastAttempt, setLastAttempt] = useState<Attempt | null>(null);

  const [history, setHistory] = useState<Attempt[]>([]);

  // categories: loaded from Firebase, with built-in questions as a fallback
  const [categories, setCategories] = useState<Category[]>(BUILTIN_CATEGORIES);
  const [catStatus, setCatStatus] = useState<"loading" | "cloud" | "offline">("loading");

  async function loadCategories() {
    setCatStatus("loading");
    try {
      const result = await fetchCategories();
      if (result.categories.length > 0) {
        setCategories(result.categories);
        setCatStatus("cloud");
      } else {
        setCategories(BUILTIN_CATEGORIES);
        setCatStatus("offline");
        // No usable questions in Firebase yet: upload the built-in ones, then reload.
        seedQuizzes()
          .then(() => {
            console.log("Questions uploaded to Firebase");
            loadCategories();
          })
          .catch((e) => console.log("Seed error:", e));
      }
    } catch (error) {
      console.log("Firebase error:", error);
      setCategories(BUILTIN_CATEGORIES);
      setCatStatus("offline");
    }
  }

  async function loadHistory(student: string) {
    try {
      setHistory(await fetchAttempts(student));
    } catch (error) {
      console.log("History load error:", error);
    }
  }

  useEffect(() => {
    if (screen !== "quiz") return;
    const id = setInterval(() => {
      setTimeLeft((t) => t - 1);
    }, 1000);
    return () => clearInterval(id);
  }, [screen]);

  useEffect(() => {
    if (screen === "quiz" && timeLeft <= 0) {
      finishQuiz(true);
    }
  }, [timeLeft, screen]);

  async function loadMyCreated() {
    setMyCreatedLoading(true);
    setMyCreatedError(false);
    try {
      setMyCreated(await fetchMyCreatedTests(userId));
    } catch (error) {
      console.log("My tests load error:", error);
      setMyCreatedError(true);
    }
    setMyCreatedLoading(false);
  }

  function openMyTests() {
    setJoinError("");
    setScreen("myTests");
    loadMyCreated();
  }

  async function handleJoin() {
    const code = joinCode.trim().toUpperCase();
    if (code.length === 0) {
      setJoinError("Enter the test code.");
      return;
    }
    setJoinBusy(true);
    setJoinError("");
    try {
      const test = await fetchTestByCode(code);
      if (!test) {
        setJoinError("No test found with this code.");
      } else {
        setJoinCode("");
        startTest(test);
      }
    } catch (error) {
      console.log("Join error:", error);
      setJoinError("Could not reach the server. Check your internet and try again.");
    }
    setJoinBusy(false);
  }

  function startCreate() {
    setNewTitle("");
    setNewMinutes("10");
    setNewQuestions([]);
    setQText("");
    setQOptions(["", "", "", ""]);
    setQCorrect(0);
    setCreateError("");
    setScreen("createTest");
  }

  function addQuestion() {
    if (qText.trim().length === 0) {
      setCreateError("Type the question first.");
      return;
    }
    const cleaned = qOptions.map((o) => o.trim());
    if (cleaned.some((o) => o.length === 0)) {
      setCreateError("Fill all 4 options.");
      return;
    }
    setNewQuestions([...newQuestions, q(qText.trim(), cleaned, qCorrect)]);
    setQText("");
    setQOptions(["", "", "", ""]);
    setQCorrect(0);
    setCreateError("");
  }

  function removeQuestion(index: number) {
    setNewQuestions(newQuestions.filter((_, i) => i !== index));
  }

  async function saveTest() {
    const title = newTitle.trim();
    const minutes = parseInt(newMinutes, 10);
    if (title.length === 0) {
      setCreateError("Give your test a title.");
      return;
    }
    if (isNaN(minutes) || minutes < 1 || minutes > 180) {
      setCreateError("Time limit must be between 1 and 180 minutes.");
      return;
    }
    if (newQuestions.length === 0) {
      setCreateError("Add at least one question.");
      return;
    }
    setCreateBusy(true);
    setCreateError("");
    try {
      const code = await createTestInFirestore({
        title: title,
        seconds: minutes * 60,
        questions: newQuestions,
        uid: userId,
        name: studentName,
      });
      setCreatedCode(code);
      setCreatedTitle(title);
      setScreen("testCreated");
    } catch (error) {
      console.log("Create test error:", error);
      setCreateError("Could not save the test. Check your internet and try again.");
    }
    setCreateBusy(false);
  }

  async function shareTest(code: string, title: string) {
    try {
      await Share.share({
        message: 'Take my test "' + title + '" on Quiz App.\nTest code: ' + code,
      });
    } catch (error) {
      console.log("Share error:", error);
    }
  }

  async function openResults(t: CreatedTest) {
    setResultsFor(t);
    setResults([]);
    setResultsLoading(true);
    setScreen("results");
    try {
      setResults(await fetchResults(t.code, userId));
    } catch (error) {
      console.log("Results load error:", error);
    }
    setResultsLoading(false);
  }

  async function handleAuth() {
    const roll = rollNo.trim();
    const name = fullName.trim();

    if (roll.length === 0 || password.length === 0) {
      setLoginError("Enter your roll number and password.");
      return;
    }
    if (authMode === "register" && name.length === 0) {
      setLoginError("Enter your name.");
      return;
    }
    if (!/^[A-Za-z0-9._-]+$/.test(roll)) {
      setLoginError("Roll number can use only letters, numbers, dot, dash and underscore.");
      return;
    }
    if (password.length < 6) {
      setLoginError("Password must be at least 6 characters.");
      return;
    }

    setAuthBusy(true);
    setLoginError("");
    try {
      let user;
      if (authMode === "register") {
        const cred = await createUserWithEmailAndPassword(auth, rollToEmail(roll), password);
        await updateProfile(cred.user, { displayName: name });
        user = cred.user;
      } else {
        const cred = await signInWithEmailAndPassword(auth, rollToEmail(roll), password);
        user = cred.user;
      }
      setUserId(user.uid);
      setStudentName(user.displayName || name || roll);
      setPassword("");
      setScreen("home");
      loadCategories();
      loadHistory(user.uid);
    } catch (error) {
      console.log("Auth error:", error);
      setLoginError(authErrorMessage(error));
    }
    setAuthBusy(false);
  }

  async function handleLogout() {
    try {
      await signOut(auth);
    } catch (error) {
      console.log("Sign out error:", error);
    }
    setRollNo("");
    setPassword("");
    setFullName("");
    setStudentName("");
    setUserId("");
    setHistory([]);
    setMyCreated([]);
    setJoinCode("");
    setLoginError("");
    setAuthMode("login");
    setScreen("login");
  }

  function startTest(test: TestData) {
    setActiveTest(test);
    setAnswers(test.questions.map(() => null));
    setCurrent(0);
    setTimeLeft(test.seconds);
    setScreen("quiz");
  }

  function chooseOption(optionIndex: number) {
    const updated = [...answers];
    updated[current] = optionIndex;
    setAnswers(updated);
  }

  function calculateScore(test: TestData, given: (number | null)[]) {
    let score = 0;
    for (let i = 0; i < test.questions.length; i++) {
      if (given[i] === test.questions[i].correctIndex) {
        score = score + 1;
      }
    }
    return score;
  }

  function finishQuiz(timedOut: boolean) {
    if (!activeTest) return;
    const attempt: Attempt = {
      id: String(Date.now()),
      title: activeTest.title,
      score: calculateScore(activeTest, answers),
      total: activeTest.questions.length,
      date: new Date().toLocaleString(),
      answers: answers,
      questions: activeTest.questions,
      timedOut: timedOut,
      createdAt: Date.now(),
      testCode: activeTest.code ?? "",
      testOwner: activeTest.owner ?? "",
    };
    setHistory((h) => [attempt, ...h]);
    saveAttempt(attempt, userId, studentName).catch((e) => console.log("Save attempt error:", e));
    setLastAttempt(attempt);
    setScreen("result");
  }

  if (screen === "login") {
    const isRegister = authMode === "register";
    return (
      <ScrollView
        style={{ backgroundColor: BG }}
        contentContainerStyle={[styles.container, styles.center, { flexGrow: 1 }]}
        keyboardShouldPersistTaps="handled"
      >
        <StatusBar barStyle="dark-content" />
        <View style={styles.logoBox}>
          <Text style={styles.logoText}>🪄</Text>
        </View>
        <Text style={styles.brand}>Quiz App</Text>
        <Text style={styles.tagline}>
          {isRegister ? "Create your student account" : "Sign in to start your test"}
        </Text>

        {isRegister ? (
          <TextInput
            style={styles.input}
            placeholder="Full name"
            placeholderTextColor="#9A8F86"
            value={fullName}
            onChangeText={setFullName}
          />
        ) : null}
        <TextInput
          style={styles.input}
          placeholder="Roll number"
          placeholderTextColor="#9A8F86"
          autoCapitalize="none"
          autoCorrect={false}
          value={rollNo}
          onChangeText={setRollNo}
        />
        <TextInput
          style={styles.input}
          placeholder="Password (at least 6 characters)"
          placeholderTextColor="#9A8F86"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        {loginError ? <Text style={styles.error}>{loginError}</Text> : null}

        <View style={styles.fullWidth}>
          <PrimaryButton
            title={authBusy ? "Please wait..." : isRegister ? "Register" : "Log in"}
            disabled={authBusy}
            onPress={handleAuth}
          />
        </View>

        <Pressable
          onPress={() => {
            setAuthMode(isRegister ? "login" : "register");
            setLoginError("");
          }}
          style={{ marginTop: 18 }}
        >
          <Text style={styles.retry}>
            {isRegister ? "Already registered? Log in" : "New student? Register"}
          </Text>
        </Pressable>
      </ScrollView>
    );
  }

  if (screen === "home") {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.homeTop}>
          <View style={styles.logoSmall}>
            <Text style={styles.logoSmallText}>🪄</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.brandSmall}>Quiz App</Text>
            <Text style={styles.tagline}>Hi, {studentName}</Text>
          </View>
          <Pressable onPress={handleLogout}>
            <Text style={styles.logout}>Log out</Text>
          </Pressable>
        </View>

        <MenuCard
          icon="📝"
          title="Take a Test"
          subtitle={categories.length + " categories, 10 questions each"}
          color={ROSE}
          onPress={() => setScreen("categories")}
        />
        <MenuCard
          icon="🗂️"
          title="My Test"
          subtitle="Create a test or join with a code"
          color={SAGE}
          onPress={openMyTests}
        />
        <MenuCard
          icon="🕘"
          title="Previous Attempts"
          subtitle={history.length + " attempted"}
          color={BLUSH}
          onPress={() => setScreen("history")}
        />
      </View>
    );
  }

  if (screen === "categories") {
    return (
      <View style={styles.container}>
        <Header title="Choose a category" onBack={() => setScreen("home")} />
        {catStatus === "loading" ? (
          <View style={styles.statusRow}>
            <ActivityIndicator color={ROSE} />
            <Text style={styles.statusText}>Loading from Firebase...</Text>
          </View>
        ) : catStatus === "cloud" ? (
          <Text style={styles.statusText}>Loaded from Firebase</Text>
        ) : (
          <View style={styles.statusRow}>
            <Text style={styles.statusText}>Offline: using built-in questions</Text>
            <Pressable onPress={loadCategories}>
              <Text style={styles.retry}>Retry</Text>
            </Pressable>
          </View>
        )}
        <ScrollView showsVerticalScrollIndicator={false}>
          {categories.map((c) => (
            <MenuCard
              key={c.id}
              icon={c.icon}
              title={c.title}
              subtitle={c.questions.length + " questions · " + formatTime(c.seconds)}
              color={c.color}
              onPress={() =>
                startTest({
                  id: c.id,
                  title: c.title,
                  seconds: c.seconds,
                  questions: c.questions,
                })
              }
            />
          ))}
        </ScrollView>
      </View>
    );
  }

  if (screen === "myTests") {
    return (
      <View style={styles.container}>
        <Header title="My Test" onBack={() => setScreen("home")} />
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <MenuCard
            icon="✏️"
            title="Create a test"
            subtitle="Write questions and get a share code"
            color={ROSE}
            onPress={startCreate}
          />

          <View style={styles.joinBox}>
            <Text style={styles.cardTitle}>Join a test</Text>
            <Text style={styles.cardSub}>Enter the 6-character code you received</Text>
            <TextInput
              style={[styles.input, styles.codeInput]}
              placeholder="CODE"
              placeholderTextColor="#9A8F86"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={6}
              value={joinCode}
              onChangeText={(t) => setJoinCode(t.toUpperCase())}
            />
            {joinError ? <Text style={styles.error}>{joinError}</Text> : null}
            <PrimaryButton
              title={joinBusy ? "Looking for test..." : "Join test"}
              color={SAGE}
              disabled={joinBusy}
              onPress={handleJoin}
            />
          </View>

          <Text style={styles.sectionTitle}>Tests I created</Text>
          {myCreatedLoading ? <Text style={styles.cardSub}>Loading...</Text> : null}
          {myCreatedError ? (
            <View style={styles.statusRow}>
              <Text style={styles.statusText}>Could not load your tests.</Text>
              <Pressable onPress={loadMyCreated}>
                <Text style={styles.retry}>Retry</Text>
              </Pressable>
            </View>
          ) : null}
          {!myCreatedLoading && !myCreatedError && myCreated.length === 0 ? (
            <Text style={styles.cardSub}>
              No tests created with this account ({studentName}).
            </Text>
          ) : null}
          {myCreated.map((t) => (
            <View key={t.code} style={styles.createdRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.createdTitle}>{t.title}</Text>
                <Text style={styles.cardSub}>
                  Code {t.code} · {t.questions.length} questions · {formatTime(t.seconds)}
                </Text>
              </View>
              <Pressable style={styles.smallBtn} onPress={() => shareTest(t.code, t.title)}>
                <Text style={styles.smallBtnText}>Share</Text>
              </Pressable>
              <Pressable
                style={[styles.smallBtn, { backgroundColor: SAGE }]}
                onPress={() => openResults(t)}
              >
                <Text style={styles.smallBtnText}>Results</Text>
              </Pressable>
            </View>
          ))}
          <View style={{ height: 24 }} />
        </ScrollView>
      </View>
    );
  }

  if (screen === "createTest") {
    const letters = ["A", "B", "C", "D"];
    return (
      <View style={styles.container}>
        <Header title="Create a test" onBack={() => setScreen("myTests")} />
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <TextInput
            style={styles.input}
            placeholder="Test title"
            placeholderTextColor="#9A8F86"
            value={newTitle}
            onChangeText={setNewTitle}
          />
          <TextInput
            style={styles.input}
            placeholder="Time limit in minutes"
            placeholderTextColor="#9A8F86"
            keyboardType="number-pad"
            value={newMinutes}
            onChangeText={setNewMinutes}
          />

          <Text style={styles.sectionTitle}>Add question {newQuestions.length + 1}</Text>
          <TextInput
            style={[styles.input, { minHeight: 80, textAlignVertical: "top" }]}
            placeholder="Type the question"
            placeholderTextColor="#9A8F86"
            multiline
            value={qText}
            onChangeText={setQText}
          />
          {qOptions.map((opt, i) => (
            <View key={i} style={styles.optRow}>
              <Pressable
                onPress={() => setQCorrect(i)}
                style={[styles.optionLetter, qCorrect === i && styles.optionLetterSelected]}
              >
                <Text style={[styles.optionLetterText, qCorrect === i && { color: WHITE }]}>
                  {letters[i]}
                </Text>
              </Pressable>
              <TextInput
                style={[styles.input, styles.optInput]}
                placeholder={"Option " + letters[i]}
                placeholderTextColor="#9A8F86"
                value={opt}
                onChangeText={(t) => {
                  const updated = [...qOptions];
                  updated[i] = t;
                  setQOptions(updated);
                }}
              />
            </View>
          ))}
          <Text style={styles.cardSub}>
            Tap a letter to mark the correct answer (now: {letters[qCorrect]})
          </Text>
          <View style={styles.gap}>
            <PrimaryButton title="Add question" color={SAGE} onPress={addQuestion} />
          </View>

          {newQuestions.length > 0 ? (
            <Text style={styles.sectionTitle}>Questions added ({newQuestions.length})</Text>
          ) : null}
          {newQuestions.map((item, i) => (
            <View key={i} style={styles.reviewBox}>
              <Text style={styles.reviewQ}>
                {i + 1}. {item.question}
              </Text>
              <Text style={{ color: BROWN, marginTop: 4 }}>
                Answer: {item.options[item.correctIndex]}
              </Text>
              <Pressable onPress={() => removeQuestion(i)}>
                <Text style={[styles.retry, { marginTop: 8, marginBottom: 0 }]}>Remove</Text>
              </Pressable>
            </View>
          ))}

          {createError ? <Text style={[styles.error, { marginTop: 10 }]}>{createError}</Text> : null}
          <View style={styles.gap}>
            <PrimaryButton
              title={createBusy ? "Saving..." : "Save test and get code"}
              disabled={createBusy}
              onPress={saveTest}
            />
          </View>
          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    );
  }

  if (screen === "testCreated") {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.resultTitle}>Test created</Text>
        <Text style={styles.resultSub}>{createdTitle}</Text>
        <View style={styles.codeBox}>
          <Text style={styles.codeBig}>{createdCode}</Text>
        </View>
        <Text style={styles.cardSub}>Share this code. Anyone using the app can join.</Text>
        <View style={styles.fullWidth}>
          <PrimaryButton title="Share code" onPress={() => shareTest(createdCode, createdTitle)} />
        </View>
        <View style={styles.fullWidth}>
          <PrimaryButton title="Back to My Test" color={SAGE} onPress={openMyTests} />
        </View>
        <View style={styles.fullWidth}>
          <PrimaryButton title="Back to home" color={BROWN} onPress={() => setScreen("home")} />
        </View>
      </View>
    );
  }

  if (screen === "results" && resultsFor) {
    const sorted = [...results].sort((a, b) => b.score - a.score);
    const average =
      sorted.length === 0
        ? 0
        : Math.round(
            sorted.reduce((sum, a) => sum + (a.total > 0 ? (a.score / a.total) * 100 : 0), 0) /
              sorted.length
          );
    return (
      <View style={styles.container}>
        <Header title="Results" onBack={() => setScreen("myTests")} />
        <Text style={styles.cardTitle}>{resultsFor.title}</Text>
        <Text style={[styles.cardSub, { marginBottom: 14 }]}>
          Code {resultsFor.code} · {sorted.length} attempts · average {average}%
        </Text>
        <ScrollView showsVerticalScrollIndicator={false}>
          {resultsLoading ? <Text style={styles.cardSub}>Loading...</Text> : null}
          {!resultsLoading && sorted.length === 0 ? (
            <Text style={styles.empty}>Nobody has attempted this test yet. Share the code to get started.</Text>
          ) : null}
          {sorted.map((a) => {
            const percent = a.total > 0 ? Math.round((a.score / a.total) * 100) : 0;
            return (
              <View key={a.id} style={styles.historyRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{a.studentName || "Student"}</Text>
                  <Text style={styles.cardSub}>{a.date}</Text>
                </View>
                <View style={styles.scorePill}>
                  <Text style={styles.scorePillText}>
                    {a.score}/{a.total} · {percent}%
                  </Text>
                </View>
              </View>
            );
          })}
        </ScrollView>
      </View>
    );
  }

  if (screen === "history") {
    return (
      <View style={styles.container}>
        <Header title="Previous Attempts" onBack={() => setScreen("home")} />
        <ScrollView showsVerticalScrollIndicator={false}>
          {history.length === 0 ? (
            <Text style={styles.empty}>
              You have not attempted any test yet. Take a test and it will show up here.
            </Text>
          ) : null}
          {history.map((a) => {
            const percent = Math.round((a.score / a.total) * 100);
            return (
              <Pressable
                key={a.id}
                style={({ pressed }) => [styles.historyRow, pressed && styles.cardPressed]}
                onPress={() => {
                  setLastAttempt(a);
                  setScreen("result");
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{a.title}</Text>
                  <Text style={styles.cardSub}>{a.date}</Text>
                </View>
                <View style={styles.scorePill}>
                  <Text style={styles.scorePillText}>
                    {a.score}/{a.total} · {percent}%
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    );
  }

  if (screen === "result" && lastAttempt) {
    const a = lastAttempt;
    const percent = Math.round((a.score / a.total) * 100);
    const passed = percent >= 50;
    return (
      <View style={styles.container}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Text style={styles.resultTitle}>{a.timedOut ? "Time's up" : "Test complete"}</Text>
          <Text style={styles.resultSub}>{a.title}</Text>
          <Text style={styles.score}>
            {a.score} / {a.total}
          </Text>
          <Text style={styles.percent}>{percent}%</Text>
          <Text style={[styles.verdict, { color: passed ? "#4E7A4B" : ROSE }]}>
            {passed ? "Passed" : "Not passed"}
          </Text>

          <Text style={styles.sectionTitle}>Review</Text>
          {a.questions.map((item, i) => {
            const picked = a.answers[i];
            const right = picked === item.correctIndex;
            return (
              <View key={i} style={styles.reviewBox}>
                <Text style={styles.reviewQ}>
                  {i + 1}. {item.question}
                </Text>
                <Text style={{ color: right ? "#4E7A4B" : ROSE, marginTop: 6 }}>
                  Your answer: {picked === null ? "Not answered" : item.options[picked]}
                </Text>
                {right ? null : (
                  <Text style={{ color: BROWN, marginTop: 2 }}>
                    Correct answer: {item.options[item.correctIndex]}
                  </Text>
                )}
              </View>
            );
          })}

          <View style={styles.gap}>
            <PrimaryButton
              title="Retake test"
              onPress={() => {
                const test: TestData = {
                  id: a.id,
                  code: a.testCode ? a.testCode : undefined,
                  owner: a.testOwner ? a.testOwner : undefined,
                  title: a.title,
                  seconds:
                    activeTest && activeTest.title === a.title ? activeTest.seconds : CATEGORY_SECONDS,
                  questions: a.questions,
                };
                startTest(test);
              }}
            />
          </View>
          <View style={styles.gap}>
            <PrimaryButton title="Back to home" color={BROWN} onPress={() => setScreen("home")} />
          </View>
          <View style={{ height: 24 }} />
        </ScrollView>
      </View>
    );
  }

  if (screen === "quiz" && activeTest) {
    const item = activeTest.questions[current];
    const isLast = current === activeTest.questions.length - 1;
    const answeredCount = answers.filter((x) => x !== null).length;
    return (
      <View style={styles.container}>
        {/* Top bar: question number and timer */}
        <View style={styles.topBar}>
          <View>
            <Text style={styles.quizTitle}>{activeTest.title}</Text>
            <Text style={styles.cardSub}>
              Question {current + 1} of {activeTest.questions.length} · {answeredCount} answered
            </Text>
          </View>
          <View style={[styles.timerBox, timeLeft <= 10 && styles.timerBoxLow]}>
            <Text style={[styles.timer, timeLeft <= 10 && styles.timerLow]}>
              {formatTime(Math.max(timeLeft, 0))}
            </Text>
          </View>
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          <Text style={styles.question}>{item.question}</Text>

          {item.options.map((option, index) => {
            const selected = answers[current] === index;
            return (
              <Pressable
                key={index}
                onPress={() => chooseOption(index)}
                style={[styles.option, selected && styles.optionSelected]}
              >
                <View style={[styles.optionLetter, selected && styles.optionLetterSelected]}>
                  <Text style={[styles.optionLetterText, selected && { color: WHITE }]}>
                    {String.fromCharCode(65 + index)}
                  </Text>
                </View>
                <Text style={[styles.optionText, selected && { color: BROWN, fontWeight: "700" }]}>
                  {option}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Navigation */}
        <View style={styles.navRow}>
          <View style={styles.navBtn}>
            <PrimaryButton
              title="Previous"
              color={SAGE}
              disabled={current === 0}
              onPress={() => setCurrent(current - 1)}
            />
          </View>
          <View style={styles.navBtn}>
            {isLast ? (
              <PrimaryButton title="Submit" color={BROWN} onPress={() => finishQuiz(false)} />
            ) : (
              <PrimaryButton title="Next" onPress={() => setCurrent(current + 1)} />
            )}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, styles.center]}>
      <PrimaryButton title="Go to home" onPress={() => setScreen("home")} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 20,
    backgroundColor: BG,
  },
  center: {
    justifyContent: "center",
    alignItems: "center",
  },
  fullWidth: {
    width: "100%",
    marginTop: 8,
  },
  gap: {
    marginTop: 12,
  },


  logoBox: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: ROSE,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  logoText: { color: WHITE, fontSize: 38, fontWeight: "800" },
  brand: { fontSize: 30, fontWeight: "800", color: ROSE },
  tagline: { fontSize: 15, color: BROWN, marginBottom: 20 },
  input: {
    width: "100%",
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: BLUSH,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: BROWN,
    marginBottom: 12,
  },
  error: { color: ROSE, alignSelf: "flex-start", marginBottom: 4 },

  homeTop: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  logoSmall: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: ROSE,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  logoSmallText: { color: WHITE, fontSize: 24, fontWeight: "800" },
  brandSmall: { fontSize: 22, fontWeight: "800", color: ROSE },
  logout: { color: BROWN, fontWeight: "700" },

  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: WHITE,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    elevation: 3,
    shadowColor: BROWN,
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  cardPressed: { opacity: 0.8 },
  iconBox: {
    width: 62,
    height: 62,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 18,
  },
  iconText: { fontSize: 30 },
  cardTextWrap: { flex: 1 },
  cardTitle: { fontSize: 20, fontWeight: "700", color: BROWN },
  cardSub: { fontSize: 13, color: "#8A7B70", marginTop: 3 },

  statusRow: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  statusText: { color: "#8A7B70", fontSize: 13, marginBottom: 12, marginRight: 10 },
  retry: { color: ROSE, fontWeight: "800", fontSize: 14, marginBottom: 12 },

  joinBox: {
    backgroundColor: WHITE,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    elevation: 3,
  },
  codeInput: { marginTop: 12, textAlign: "center", fontSize: 22, letterSpacing: 4, fontWeight: "800" },
  createdRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: WHITE,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
  },
  createdTitle: { fontSize: 17, fontWeight: "700", color: BROWN },
  smallBtn: {
    backgroundColor: ROSE,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginLeft: 8,
  },
  smallBtnText: { color: WHITE, fontWeight: "800", fontSize: 13 },
  optRow: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  optInput: { flex: 1, marginBottom: 0, width: undefined },
  codeBox: {
    backgroundColor: WHITE,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: ROSE,
    paddingHorizontal: 28,
    paddingVertical: 18,
    marginVertical: 22,
  },
  codeBig: { fontSize: 44, fontWeight: "800", color: ROSE, letterSpacing: 6 },

  /* header */
  header: { marginBottom: 18 },
  backBtn: { marginBottom: 6 },
  backText: { color: ROSE, fontSize: 16, fontWeight: "700" },
  headerTitle: { fontSize: 26, fontWeight: "800", color: BROWN },
  empty: { color: BROWN, fontSize: 16, marginTop: 20, lineHeight: 22 },

  /* history */
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: WHITE,
    borderRadius: 14,
    borderLeftWidth: 6,
    borderLeftColor: ROSE,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
  },
  scorePill: {
    backgroundColor: BLUSH,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  scorePillText: { color: BROWN, fontWeight: "700" },

  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  quizTitle: { fontSize: 18, fontWeight: "800", color: BROWN },
  timerBox: {
    backgroundColor: WHITE,
    borderWidth: 2,
    borderColor: SAGE,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  timerBoxLow: { borderColor: ROSE },
  timer: { fontSize: 20, fontWeight: "800", color: BROWN },
  timerLow: { color: ROSE },
  question: {
    fontSize: 22,
    fontWeight: "800",
    color: BROWN,
    marginBottom: 18,
    lineHeight: 30,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "transparent",
    padding: 14,
    marginBottom: 12,
  },
  optionSelected: { borderColor: ROSE, backgroundColor: "#FDECEC" },
  optionLetter: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: BLUSH,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  optionLetterSelected: { backgroundColor: ROSE },
  optionLetterText: { fontWeight: "800", color: BROWN },
  optionText: { flex: 1, fontSize: 16, color: BROWN },
  navRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  navBtn: { flex: 1, marginHorizontal: 6 },

  btn: {
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: "center",
  },
  btnDisabled: { opacity: 0.4 },
  btnText: { color: WHITE, fontSize: 16, fontWeight: "800" },

  /* result */
  resultTitle: {
    fontSize: 30,
    fontWeight: "800",
    color: ROSE,
    textAlign: "center",
  },
  resultSub: { textAlign: "center", color: BROWN, fontSize: 16, marginTop: 4 },
  score: {
    fontSize: 56,
    fontWeight: "800",
    color: BROWN,
    textAlign: "center",
    marginTop: 10,
  },
  percent: { fontSize: 20, color: BROWN, textAlign: "center" },
  verdict: {
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
    marginTop: 6,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: BROWN,
    marginTop: 14,
    marginBottom: 10,
  },
  reviewBox: {
    backgroundColor: WHITE,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  reviewQ: { fontSize: 15, fontWeight: "700", color: BROWN },
});

