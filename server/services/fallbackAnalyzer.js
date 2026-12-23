/**
 * Local fallback analyzer.
 *
 * Used when GEMINI_API_KEY is not set, or when the Gemini API call fails,
 * so the app still works end-to-end (for example in a demo without a key).
 *
 * How it works:
 * 1. A dictionary of well-known skills, each with aliases (e.g. "Node.js"
 *    also matches "nodejs" and "node js").
 * 2. Find which skills the job description asks for and which ones the
 *    resume mentions.
 * 3. matchScore = matched / required skills from the JD (as a percentage).
 * 4. Build interview questions and a prep plan from templates, personalised
 *    with the matched/missing skills and the target role.
 */

// [display name, ...aliases to search for]
const SKILL_DICTIONARY = [
  ['JavaScript', 'javascript', 'js', 'es6'],
  ['TypeScript', 'typescript'],
  ['React', 'react', 'reactjs', 'react.js'],
  ['Node.js', 'node.js', 'nodejs', 'node js'],
  ['Express', 'express', 'express.js', 'expressjs'],
  ['MongoDB', 'mongodb', 'mongo'],
  ['Mongoose', 'mongoose'],
  ['HTML', 'html', 'html5'],
  ['CSS', 'css', 'css3'],
  ['Tailwind CSS', 'tailwind'],
  ['Redux', 'redux'],
  ['Next.js', 'next.js', 'nextjs'],
  ['Angular', 'angular'],
  ['Vue.js', 'vue', 'vue.js', 'vuejs'],
  ['Python', 'python'],
  ['Java', 'java'],
  ['C++', 'c++'],
  ['C', 'c programming'],
  ['SQL', 'sql'],
  ['MySQL', 'mysql'],
  ['PostgreSQL', 'postgresql', 'postgres'],
  ['REST APIs', 'rest api', 'restful', 'rest apis'],
  ['GraphQL', 'graphql'],
  ['Git', 'git'],
  ['GitHub', 'github'],
  ['Docker', 'docker'],
  ['Kubernetes', 'kubernetes', 'k8s'],
  ['AWS', 'aws', 'amazon web services'],
  ['Azure', 'azure'],
  ['GCP', 'gcp', 'google cloud'],
  ['Firebase', 'firebase'],
  ['Redis', 'redis'],
  ['Data Structures', 'data structures', 'dsa'],
  ['Algorithms', 'algorithms'],
  ['OOP', 'oop', 'object oriented', 'object-oriented'],
  ['DBMS', 'dbms', 'database management'],
  ['Operating Systems', 'operating systems', 'operating system'],
  ['Computer Networks', 'computer networks', 'networking'],
  ['Machine Learning', 'machine learning', 'ml models'],
  ['Deep Learning', 'deep learning'],
  ['TensorFlow', 'tensorflow'],
  ['PyTorch', 'pytorch'],
  ['Pandas', 'pandas'],
  ['NumPy', 'numpy'],
  ['scikit-learn', 'scikit-learn', 'sklearn'],
  ['NLP', 'nlp', 'natural language processing'],
  ['LLMs', 'llm', 'large language model'],
  ['RAG', 'rag', 'retrieval augmented'],
  ['Prompt Engineering', 'prompt engineering'],
  ['Gemini API', 'gemini'],
  ['OpenAI API', 'openai'],
  ['JWT', 'jwt', 'json web token'],
  ['Authentication', 'authentication', 'auth'],
  ['Testing', 'testing', 'unit tests', 'jest'],
  ['CI/CD', 'ci/cd', 'continuous integration'],
  ['Linux', 'linux'],
  ['Agile', 'agile', 'scrum'],
  ['System Design', 'system design'],
  ['Microservices', 'microservices'],
  ['SolidWorks', 'solidworks'],
  ['AutoCAD', 'autocad'],
  ['MATLAB', 'matlab'],
  ['ANSYS', 'ansys'],
  ['Excel', 'excel'],
  ['Power BI', 'power bi'],
  ['Tableau', 'tableau'],
  ['Communication', 'communication'],
  ['Problem Solving', 'problem solving', 'problem-solving'],
  ['Teamwork', 'teamwork', 'team work'],
  ['Leadership', 'leadership'],
];

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Word-boundary search so "java" does not match inside "javascript".
function mentions(text, alias) {
  const pattern = new RegExp(`(?<![a-z0-9+#])${escapeRegExp(alias)}(?![a-z0-9+#])`, 'i');
  return pattern.test(text);
}

function findSkills(text) {
  const lower = ` ${String(text || '').toLowerCase()} `;
  return SKILL_DICTIONARY
    .filter(([, ...aliases]) => aliases.some((alias) => mentions(lower, alias)))
    .map(([name]) => name);
}

const TECHNICAL_TEMPLATES = {
  matched: [
    (skill, role) => ({
      question: `You have listed ${skill} on your resume. Explain how you used it in a project and what problems you faced.`,
      whyAsked: `The job description asks for ${skill}, so the interviewer will verify your hands-on experience.`,
      hint: 'Use one concrete project: what you built, your role, and one challenge you solved.',
    }),
    (skill) => ({
      question: `What are the most important concepts in ${skill} that a beginner often gets wrong?`,
      whyAsked: `Checks depth of understanding, not just keywords, for a required skill (${skill}).`,
      hint: 'Pick 2-3 core concepts and explain each with a tiny example.',
    }),
  ],
  missing: [
    (skill, role) => ({
      question: `This ${role} role uses ${skill}. What do you know about it so far, and how would you get up to speed?`,
      whyAsked: `${skill} appears in the job description but not on your resume, so expect a question about the gap.`,
      hint: 'Be honest, share what you have read/tried, and connect it to a similar skill you already know.',
    }),
    (skill) => ({
      question: `Explain the basics of ${skill} and where it fits in a typical project.`,
      whyAsked: `A common screening question for a required skill you have not listed (${skill}).`,
      hint: 'Learn the one-line definition, one use case, and one small hands-on example before the interview.',
    }),
  ],
};

const BEHAVIORAL_TEMPLATES = [
  (role) => ({
    question: `Tell me about yourself and why you are interested in this ${role} role.`,
    whyAsked: 'Almost every interview starts here; it sets the tone for the rest.',
    hint: 'Keep it to 60-90 seconds: background, strongest skills, one project, why this role.',
  }),
  () => ({
    question: 'Describe a difficult problem you solved in a project. What was your approach?',
    whyAsked: 'Tests problem-solving and how you think under pressure.',
    hint: 'Use STAR: Situation, Task, Action, Result. Focus on your actions.',
  }),
  () => ({
    question: 'Tell me about a time you worked in a team and there was a disagreement. How did you handle it?',
    whyAsked: 'Checks teamwork and communication, which matter in every engineering role.',
    hint: 'Show listening and a respectful resolution; never blame teammates.',
  }),
  () => ({
    question: 'How do you learn a new technology quickly when a project needs it?',
    whyAsked: 'Shows self-learning ability, important for interns and freshers.',
    hint: 'Give a real example: docs, a small project, then applying it.',
  }),
  (role) => ({
    question: `Where do you see yourself in 2-3 years if you join as a ${role}?`,
    whyAsked: 'Checks motivation and whether your goals match the role.',
    hint: 'Connect your growth plan to skills this role will teach you.',
  }),
];

function buildPreparationPlan(role, matchedSkills, missingSkills) {
  const plan = [];
  if (missingSkills.length > 0) {
    plan.push({
      title: `Close the top skill gaps: ${missingSkills.slice(0, 3).join(', ')}`,
      description: `These skills are in the job description but missing from your resume. Learn the basics of each and build one small hands-on example you can talk about.`,
      duration: '3-5 days',
    });
  }
  if (matchedSkills.length > 0) {
    plan.push({
      title: `Revise your strong skills: ${matchedSkills.slice(0, 3).join(', ')}`,
      description: 'Prepare one project story per skill (problem, your contribution, result) and revise core concepts and common interview questions.',
      duration: '2-3 days',
    });
  }
  plan.push({
    title: `Practice ${role} fundamentals`,
    description: 'Revise the core subjects for this role (for software roles: data structures, OOP, DBMS and OS basics) and solve a few practice problems daily.',
    duration: 'Daily, 1-2 hours',
  });
  plan.push({
    title: 'Mock interview and resume walkthrough',
    description: 'Do one mock interview with a friend or AI tool. Be ready to explain every line of your resume, especially each project and technology listed.',
    duration: '1 day',
  });
  plan.push({
    title: 'Research the company',
    description: 'Read about the company, its products and recent news. Prepare 2-3 thoughtful questions to ask the interviewer at the end.',
    duration: 'Half a day',
  });
  return plan;
}

/**
 * Analyze a resume against a job description locally.
 * Returns the same shape the Gemini service returns.
 */
function analyzeLocally({ targetRole, jobDescription, resumeText }) {
  const requiredSkills = findSkills(jobDescription);
  const resumeSkills = findSkills(resumeText);

  const matchedSkills = requiredSkills.filter((skill) => resumeSkills.includes(skill));
  const missingSkills = requiredSkills.filter((skill) => !resumeSkills.includes(skill));

  // If the JD mentions no known skills, fall back to showing resume skills
  // with a neutral score instead of a misleading 0 or 100.
  let matchScore;
  if (requiredSkills.length === 0) {
    matchScore = 50;
  } else {
    matchScore = Math.round((matchedSkills.length / requiredSkills.length) * 100);
  }

  const technicalQuestions = [];
  matchedSkills.slice(0, 3).forEach((skill, i) => {
    technicalQuestions.push(TECHNICAL_TEMPLATES.matched[i % TECHNICAL_TEMPLATES.matched.length](skill, targetRole));
  });
  missingSkills.slice(0, 3).forEach((skill, i) => {
    technicalQuestions.push(TECHNICAL_TEMPLATES.missing[i % TECHNICAL_TEMPLATES.missing.length](skill, targetRole));
  });
  if (technicalQuestions.length === 0) {
    technicalQuestions.push({
      question: `Walk me through a project that best shows your fit for this ${targetRole} role.`,
      whyAsked: 'No specific skills were detected, so expect a general project deep-dive.',
      hint: 'Explain the problem, tech stack, your role, and what you learned.',
    });
  }

  return {
    matchScore,
    matchedSkills: requiredSkills.length === 0 ? resumeSkills : matchedSkills,
    missingSkills,
    technicalQuestions,
    behavioralQuestions: BEHAVIORAL_TEMPLATES.map((make) => make(targetRole)),
    preparationPlan: buildPreparationPlan(targetRole, matchedSkills, missingSkills),
    engine: 'local',
  };
}

module.exports = { analyzeLocally, findSkills, SKILL_DICTIONARY };
