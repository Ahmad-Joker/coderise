-- ============================================================
-- CodeRise — MySQL Schema
-- Run this file once to create all tables and seed the courses.
-- The init.js script reads and executes this file automatically.
-- ============================================================

-- Drop existing tables (safe re-run)
DROP TABLE IF EXISTS feedback_log;
DROP TABLE IF EXISTS user_progress;
DROP TABLE IF EXISTS lessons;
DROP TABLE IF EXISTS courses;
DROP TABLE IF EXISTS users;

-- ===== Users =====
CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('student', 'admin') NOT NULL DEFAULT 'student',
  xp            INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ===== Courses =====
CREATE TABLE courses (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  slug        VARCHAR(100) NOT NULL UNIQUE,
  title       VARCHAR(200) NOT NULL,
  subtitle    TEXT NOT NULL,
  language    ENUM('python', 'web') NOT NULL,
  icon        VARCHAR(20) NOT NULL,
  position    INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ===== Lessons =====
CREATE TABLE lessons (
  id                 INT AUTO_INCREMENT PRIMARY KEY,
  course_id          INT NOT NULL,
  slug               VARCHAR(100) NOT NULL,
  title              VARCHAR(200) NOT NULL,
  subtitle           VARCHAR(300) NOT NULL,
  duration           VARCHAR(20) NOT NULL,
  concept_heading    VARCHAR(200) NOT NULL,
  concept_body       TEXT NOT NULL,           -- JSON-encoded array of paragraphs
  example_code       TEXT,
  challenge          TEXT NOT NULL,
  starter_code       TEXT NOT NULL,
  reference_solution TEXT NOT NULL,
  tests              TEXT,                    -- JSON-encoded array of {name, check}
  position           INT NOT NULL DEFAULT 0,
  created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  UNIQUE KEY uniq_course_slug (course_id, slug)
);

-- ===== User progress =====
CREATE TABLE user_progress (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT NOT NULL,
  lesson_id    INT NOT NULL,
  code_submitted TEXT,
  completed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
  UNIQUE KEY uniq_user_lesson (user_id, lesson_id)
);

-- ===== Feedback log (every Claude call recorded for grading transparency) =====
CREATE TABLE feedback_log (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  user_id         INT,
  lesson_id       INT,
  student_code    TEXT,
  claude_response TEXT,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE SET NULL
);

-- ============================================================
-- Seed data — two courses, six lessons
-- ============================================================

INSERT INTO courses (slug, title, subtitle, language, icon, position) VALUES
('python-basics', 'Python for Beginners',
 'Your first three steps with the most beginner-friendly language in the world.',
 'python', 'Py', 1),
('html-css-basics', 'HTML & CSS Foundations',
 'Structure and style your first three web pages.',
 'web', '</>', 2);

-- Python lessons
INSERT INTO lessons (course_id, slug, title, subtitle, duration, concept_heading, concept_body, example_code, challenge, starter_code, reference_solution, tests, position) VALUES
(1, 'variables', 'Variables', 'Give names to values so you can reuse them.', '8 min',
 'Variables are labels',
 '["In Python, a variable is just a name you attach to a value. Once you have given something a name, you can use that name instead of the value itself.", "You create a variable with a single = sign. The name goes on the left, the value goes on the right.", "Variables make your code readable. Instead of repeating the number 365, you can write days_in_year and anyone reading your code instantly knows what it means."]',
 'name = "Ahmad"\nage = 20\nprint(name)   # Ahmad\nprint(age)    # 20',
 'Create a variable called `city` with the value `"Alexandria"`, and a variable called `population` with the value `5200000`. Then print each on its own line.',
 '# Create your two variables here\n\n# Then print them below\n\n',
 'city = "Alexandria"\npopulation = 5200000\nprint(city)\nprint(population)',
 '[{"name":"city is set to Alexandria","check":"city == ''Alexandria''"},{"name":"population is set to 5200000","check":"population == 5200000"},{"name":"Output includes both values on separate lines","check":"__stdout__.strip().split(chr(10)) == [''Alexandria'', ''5200000'']"}]',
 1),

(1, 'strings', 'Strings & f-strings', 'Weave variables into sentences that read like English.', '10 min',
 'Strings are text. f-strings make them dynamic.',
 '["A string is a piece of text wrapped in quotes — \"hello\" or ''hello'', Python does not mind which.", "The magic comes from f-strings: put an f right before the opening quote, then wrap any variable in {curly braces} inside the string. Python swaps it in for you.", "It is the cleanest way to build sentences from data. No plus signs, no juggling — just English with placeholders."]',
 'name = "Laila"\nscore = 92\nmessage = f"{name} scored {score} out of 100."\nprint(message)',
 'Given the variables below, print a sentence in the form: `"<name> is <age> and lives in <city>."` using an f-string.',
 'name = "Mahmoud"\nage = 24\ncity = "Cairo"\n\n# Build and print your sentence below\n\n',
 'name = "Mahmoud"\nage = 24\ncity = "Cairo"\nprint(f"{name} is {age} and lives in {city}.")',
 '[{"name":"Output is exactly: Mahmoud is 24 and lives in Cairo.","check":"__stdout__.strip() == ''Mahmoud is 24 and lives in Cairo.''"}]',
 2),

(1, 'functions', 'Your first function', 'Package logic under a name you can call again.', '12 min',
 'Functions are mini-programs',
 '["A function is a chunk of code you give a name. Once defined, you can call it anywhere — over and over — without rewriting the logic.", "You define one with def, followed by the name, parentheses, and a colon. Anything inside the indented block runs when you call the function.", "Functions can take inputs (called parameters) and return a result. Think of them as little machines: feed them something, get something back."]',
 'def square(n):\n    return n * n\n\nprint(square(5))   # 25',
 'Write a function called `greet` that takes one parameter, `name`, and returns the string `"Hello, <name>!"`. Then call it with `"world"` and print the result.',
 '# Define your function here\n\n# Then call it with "world" and print the result\n\n',
 'def greet(name):\n    return f"Hello, {name}!"\n\nprint(greet("world"))',
 '[{"name":"greet is callable","check":"callable(greet)"},{"name":"greet(\"world\") returns \"Hello, world!\"","check":"greet(''world'') == ''Hello, world!''"},{"name":"Output contains Hello, world!","check":"''Hello, world!'' in __stdout__"}]',
 3);

-- HTML/CSS lessons
INSERT INTO lessons (course_id, slug, title, subtitle, duration, concept_heading, concept_body, example_code, challenge, starter_code, reference_solution, tests, position) VALUES
(2, 'first-page', 'Your first page', 'Headings, paragraphs, and a tiny bit of structure.', '8 min',
 'HTML is the skeleton of the web',
 '["Every webpage you have ever visited is built from HTML tags. A tag is a word wrapped in angle brackets — like h1 for a heading or p for a paragraph.", "Most tags come in pairs: an opening tag and a closing tag. The closing tag has a forward slash. Whatever sits between them is the content.", "The two tags you will use constantly: h1 through h6 for headings (biggest to smallest), and p for paragraphs."]',
 '<h1>My first page</h1>\n<p>Hello, world.</p>',
 'Build a tiny "about me" page: an h1 with your name, an h2 that says "About me", and a p with one sentence of introduction.',
 '<h1>Your name here</h1>\n\n',
 '<h1>Ahmad</h1>\n<h2>About me</h2>\n<p>I am learning to code at CodeRise.</p>',
 NULL,
 1),

(2, 'styling', 'Styling with CSS', 'Colors, fonts, and spacing.', '10 min',
 'CSS decorates your HTML',
 '["HTML gives you structure. CSS gives you style. You write CSS rules that target your HTML tags and describe how they should look.", "Inside a style tag in your page, write the tag name (the selector), then a block of property: value pairs between curly braces.", "The properties you will meet first: color, background, font-family, font-size, and padding."]',
 '<style>\n  h1 { color: #ff2d92; }\n  p  { color: #7c3aed; }\n</style>\n<h1>Styled</h1>',
 'Style the page so the h1 is hot pink (`#ff2d92`) and centered, and the p has padding of `20px` and a background of `#fef9ff`.',
 '<style>\n  /* Your CSS here */\n\n</style>\n\n<h1>CodeRise</h1>\n<p>Learn to code, beautifully.</p>',
 '<style>\n  h1 { color: #ff2d92; text-align: center; }\n  p  { padding: 20px; background: #fef9ff; }\n</style>\n<h1>CodeRise</h1>\n<p>Learn to code, beautifully.</p>',
 NULL,
 2),

(2, 'flexbox', 'Flexbox layout', 'Lay things side by side without wrestling.', '14 min',
 'Flexbox arranges children in a row or column',
 '["Flexbox is the modern way to lay things out. You turn any container into a flex container with one line of CSS, and its direct children line up automatically.", "The magic: display: flex on the parent. Children line up in a row, left to right.", "Then you can space them with gap, push them apart with justify-content, and center them with align-items."]',
 '<style>\n  .row { display: flex; gap: 16px; }\n</style>\n<div class="row"><div>A</div><div>B</div></div>',
 'Make the three cards sit side by side, with `20px` gap, centered horizontally. Give each card a hot-pink (`#ff2d92`) background and white text.',
 '<style>\n  .row {\n    /* your flex rules */\n\n  }\n  .card {\n    padding: 24px;\n    border-radius: 16px;\n    /* color and background */\n\n  }\n</style>\n\n<div class="row">\n  <div class="card">Python</div>\n  <div class="card">HTML</div>\n  <div class="card">CSS</div>\n</div>',
 '<style>\n  .row { display: flex; gap: 20px; justify-content: center; }\n  .card { padding: 24px; border-radius: 16px; background: #ff2d92; color: white; }\n</style>\n<div class="row">\n  <div class="card">Python</div>\n  <div class="card">HTML</div>\n  <div class="card">CSS</div>\n</div>',
 NULL,
 3);
