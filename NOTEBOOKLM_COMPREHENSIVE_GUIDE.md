# ClarifyIt - Complete App Documentation for NotebookLM
## Comprehensive Guide for Marketing, Presentations, and Client Materials

---

# TABLE OF CONTENTS

1. [Executive Summary](#executive-summary)
2. [App Overview](#app-overview)
3. [Core Features & Capabilities](#core-features--capabilities)
4. [Platform Information](#platform-information)
5. [Subscription Tiers & Pricing](#subscription-tiers--pricing)
6. [Technical Specifications](#technical-specifications)
7. [User Experience & Workflows](#user-experience--workflows)
8. [Target Audience & Use Cases](#target-audience--use-cases)
9. [Competitive Advantages](#competitive-advantages)
10. [File Format Support](#file-format-support)
11. [Language Support](#language-support)
12. [Security & Privacy](#security--privacy)
13. [Testing Scenarios](#testing-scenarios)
14. [Client-Facing Information](#client-facing-information)
15. [Marketing Messaging](#marketing-messaging)
16. [Feature Deep Dives](#feature-deep-dives)

---

# EXECUTIVE SUMMARY

**ClarifyIt** is an AI-powered study assistant mobile and web application that transforms study materials into comprehensive learning tools. The app uses advanced artificial intelligence to analyze documents, solve math problems, generate flashcards and quizzes, and provide personalized tutoring through an intelligent chat interface.

**Key Value Proposition:**
- Transform any study material (text, PDFs, images, audio, spreadsheets) into summaries, flashcards, and quizzes in seconds
- Step-by-step math problem solver with visual explanations
- AI chat tutor that understands your study materials
- Automatic study time tracking and progress monitoring
- Personalized study schedules and goal setting

**Target Market:** Students (high school, college, graduate), lifelong learners, and anyone seeking efficient study methods

**Business Model:** Freemium with three tiers: Free, Pro ($14.99/month or $119/year), Premium ($19.99/month or $199/year)

**Platforms:** iOS (native app), Android (native app), Web (responsive web app)

---

# APP OVERVIEW

## What is ClarifyIt?

ClarifyIt is an intelligent study companion that uses cutting-edge AI technology to help students learn more efficiently. Instead of spending hours reading and re-reading materials, ClarifyIt analyzes content and creates interactive learning tools automatically.

## Core Philosophy

**"Study Smarter, Not Harder"**

ClarifyIt believes that effective studying isn't about spending more time—it's about using the right tools and techniques. The app combines:
- **AI-Powered Analysis** - Instant understanding of complex materials
- **Active Learning** - Flashcards and quizzes for better retention
- **Personalized Support** - AI tutor that adapts to your needs
- **Progress Tracking** - Data-driven insights into your learning

## App Tagline Options

1. "Study Smarter, Not Harder"
2. "Your AI Study Companion"
3. "Transform How You Learn"
4. "Study Smarter, Learn Faster, Ace Your Exams"
5. "AI-Powered Learning Made Simple"

---

# CORE FEATURES & CAPABILITIES

## 1. Instant AI Analysis (Study Toolkit Generation)

### What It Does
Uploads study materials and generates comprehensive learning toolkits including summaries, key points, flashcards, and quizzes.

### How It Works
1. User uploads materials (text, PDF, image, spreadsheet, or audio)
2. AI analyzes content using GPT-4o-mini model
3. Generates structured output:
   - **Project Name** (3-5 words summarizing the content)
   - **Summary** (3-4 sentences)
   - **Key Points** (5 bullet points)
   - **Flashcards** (customizable count: 3-100 depending on tier)
   - **Quiz Questions** (customizable count: 3-100 depending on tier)

### Supported Input Formats
- **Text Notes**: Direct typing or pasting (up to 15,000 characters)
- **PDF Documents**: Text-based PDFs (extracted via unpdf library)
- **Images**: Photos of notes, whiteboards, diagrams (PNG, JPG, JPEG)
- **Spreadsheets**: Excel (XLSX) and CSV files
- **Audio Files**: MP3, M4A, WAV (Pro/Premium only)
  - Automatic transcription using Groq Whisper V3 Turbo (primary) or OpenAI Whisper (fallback)
  - Transcription exported as PDF

### Technical Details
- **AI Model**: GPT-4o-mini via OpenRouter API
- **Processing Time**: 30-60 seconds average
- **Max File Size**: 45MB (images/PDFs), 100MB (audio)
- **Language Support**: English, Spanish, Arabic, French
- **Output Format**: JSON with structured data

### Use Cases
- Upload lecture notes before class for quick review
- Analyze textbook chapters for exam preparation
- Process research papers for thesis work
- Convert audio lectures to text and get summaries
- Extract key information from data spreadsheets

---

## 2. Step-by-Step Math Solver

### What It Does
Solves math problems with detailed, step-by-step explanations. Teaches concepts, not just answers.

### How It Works
1. User inputs problem via text or photo
2. AI recognizes problem type (algebra, geometry, calculus, etc.)
3. Determines if visual explanation needed (geometry, graphs, etc.)
4. Generates solution with:
   - **Recognized Problem** (restated clearly)
   - **Final Answer** (with units if applicable)
   - **Solution Steps** (detailed explanations)
   - **Key Concepts** (tags for learning)
   - **Visual Explanation** (SVG diagrams for geometry - Pro/Premium)
   - **Practice Problems** (similar problems for reinforcement)

### Input Methods
- **Text Input**: Type problems in natural language
  - Example: "Solve for x: 2x + 5 = 13"
  - Example: "Find the area of a circle with radius 5"
- **Image Upload**: Photo of problem from textbook/worksheet
  - Supports handwritten and printed text
  - OCR processing for text extraction

### Math Topics Supported
- **Elementary**: Basic arithmetic, fractions, decimals
- **Algebra**: Linear equations, quadratics, systems
- **Geometry**: Shapes, angles, area, volume, theorems
- **Trigonometry**: Sine, cosine, tangent, identities
- **Calculus**: Derivatives, integrals, limits
- **Statistics**: Probability, distributions, analysis
- **Advanced**: Linear algebra, differential equations

### Visual Features (Pro/Premium)
- **SVG Diagrams**: Interactive geometry diagrams
- **Coordinate Graphs**: Function plotting
- **Shape Diagrams**: Labeled geometric figures
- **Step-by-Step Visuals**: Animated solution progression

### Practice Mode
- **Grade Levels**: 1st Grade through College
- **Subject Categories**: Algebra, Geometry, Trigonometry, Calculus, Statistics
- **Auto-Generated Problems**: 5 practice questions per session
- **Difficulty Adaptation**: Adjusts based on grade level

### Technical Details
- **AI Model**: GPT-4o-mini via OpenRouter (simple problems), GPT-4o-mini (visual problems)
- **Processing Time**: 20-40 seconds average
- **Image Processing**: Base64 encoding for vision models
- **Max File Size**: 25MB per image

---

## 3. AI Chat Assistant (Specialist)

### What It Does
Context-aware AI tutor that answers questions about analyzed study materials. Understands your projects and provides personalized help.

### How It Works
1. User analyzes a project (creates study toolkit)
2. Accesses chat from project page
3. Asks questions about the material
4. AI responds using project context
5. Can generate visual diagrams for math projects

### Features
- **Context-Aware**: Remembers your analyzed projects
- **Project-Specific**: Answers based on uploaded materials
- **Transparent AI**: Indicates when going beyond source material
- **Visual Explanations**: SVG diagrams for math/geometry questions
- **Conversation History**: Maintains context across messages
- **Multi-Language**: Responds in user's preferred language

### Chat Capabilities
- **Question Answering**: "What is the main difference between X and Y?"
- **Clarifications**: "Can you explain this concept in simpler terms?"
- **Deep Dives**: "How does this relate to what we learned earlier?"
- **Practical Applications**: "What are real-world uses of this theory?"
- **Math Help**: Visual diagrams for geometry problems

### AI Behavior
- **Primary Source**: Tries to answer from uploaded materials first
- **Extended Context**: Can provide additional information when needed
- **Transparency**: Labels AI-generated content beyond source
- **Educational Focus**: Always explains, never just gives answers

### Technical Details
- **AI Model**: GPT-4o-mini (regular chat), Qwen 2.5 Math 72B (math projects)
- **Context Window**: Last 5 user messages
- **Response Time**: 2-5 seconds average
- **Unlimited for Premium**: Premium users have no message limits

---

## 4. Dynamic Flashcards

### What It Does
Automatically generates flashcards from study materials. Interactive study tool with progress tracking.

### How It Works
1. Flashcards auto-generated during analysis
2. User studies by flipping cards
3. Marks cards as "Know It" or "Study Again"
4. System tracks progress and focuses on difficult cards

### Features
- **Auto-Generation**: Created from analyzed content
- **Interactive UI**: Tap to flip, swipe to navigate
- **Progress Tracking**: Visual indicators for mastery
- **Adaptive Learning**: Focus on cards needing review
- **Customizable Count**: 3-100 cards per toolkit (tier-dependent)

### Study Techniques
- **Spaced Repetition**: System suggests review timing
- **Active Recall**: Test yourself before flipping
- **Focus Mode**: Study only difficult cards
- **Progress Visualization**: See mastery percentage

### Technical Details
- **Generation**: Part of analysis output
- **Storage**: Saved with project data
- **Offline Access**: Available after initial generation
- **Sync**: Cross-device synchronization

---

## 5. Custom Quizzes

### What It Does
AI-generated multiple-choice quizzes based on study materials. Tests knowledge with instant feedback.

### How It Works
1. Quizzes auto-generated during analysis
2. User selects difficulty (Easy, Medium, Hard)
3. Answers questions with multiple-choice options
4. Receives instant feedback and explanations
5. Tracks scores and identifies weak areas

### Features
- **AI-Generated**: Created from analyzed content
- **Multiple Choice**: 4 options per question
- **Instant Feedback**: Immediate correct/incorrect indication
- **Detailed Explanations**: Why answers are right or wrong
- **Score Tracking**: Percentage and correct count
- **Difficulty Levels**: Easy, Medium, Hard
- **Customizable Count**: 3-100 questions per toolkit (tier-dependent)

### Quiz Structure
- **Question**: Clear, specific question
- **Options**: 4 labeled choices (A, B, C, D)
- **Correct Answer**: Marked with explanation
- **Step-by-Step Solution**: Detailed reasoning

### Technical Details
- **Generation**: Part of analysis output
- **Storage**: Saved with project data
- **Scoring**: Real-time calculation
- **Review Mode**: Can retake quizzes

---

## 6. Project History & Organization

### What It Does
Saves all analyses as projects for easy access and review. Organizes study materials in one place.

### How It Works
1. Projects automatically saved after analysis
2. User can name projects during save
3. Access from History page
4. View summaries, flashcards, quizzes anytime
5. Delete or review projects as needed

### Features
- **Automatic Saving**: Projects saved when created
- **Easy Access**: All projects in one place
- **Search & Filter**: Find projects quickly
- **Project Details**: Full toolkit access
- **Cross-Device Sync**: Access from any device
- **Organization**: Separate sections for Analysis and Math

### Project Types
- **Analysis Projects**: Study toolkits with summaries, flashcards, quizzes
- **Math Projects**: Math solutions with steps and visual explanations

### Technical Details
- **Storage**: Supabase database
- **Sync**: Real-time across devices
- **Backup**: Automatic cloud backup
- **Export**: Can export transcriptions as PDF

---

## 7. Study Goals & Progress Tracking

### What It Does
Set weekly study goals and track progress with visual indicators. Stay motivated with clear targets.

### How It Works
1. User sets weekly study goals
2. System tracks activities (analyses, math problems, study time)
3. Visual progress indicators show completion
4. Achievements unlocked when goals met
5. Weekly reset for new goals

### Features
- **Goal Setting**: Customizable weekly objectives
- **Progress Visualization**: Visual progress bars
- **Achievement Tracking**: Celebrate completions
- **Motivation**: Clear targets to stay focused
- **Flexible Goals**: Adjust as needed

### Tracked Metrics
- Study toolkits created
- Math problems solved
- Chat messages sent
- Study time spent
- Flashcards reviewed
- Quizzes completed

---

## 8. AI Study Schedules

### What It Does
Personalized study plans created by AI based on projects and deadlines. Optimized scheduling for effective learning.

### How It Works
1. AI analyzes user's project history
2. Considers deadlines and priorities
3. Generates 3-item schedule
4. Suggests optimal study times
5. Updates based on progress

### Features
- **Personalized Plans**: Tailored to specific needs
- **Deadline Awareness**: Considers project deadlines
- **Optimized Scheduling**: Suggests best study times
- **Flexible Adjustments**: Modify plans as needed
- **Visual Timeline**: Clear schedule display

### Schedule Items Include
- **Icon**: Material symbol for visual identification
- **Task**: Concise instruction
- **Day**: Friendly label (e.g., "Today · 4:00 PM")

### Technical Details
- **AI Model**: GPT-4o-mini via OpenRouter
- **Generation**: On-demand when viewing dashboard
- **Storage**: Cached for quick access

---

## 9. Automatic Time Tracking

### What It Does
Automatically tracks study time across subjects. Provides insights into learning patterns.

### How It Works
1. System detects when user is on study pages
2. Tracks time spent on Analysis, Math, Chat, Flashcards, Quizzes
3. Aggregates data by subject/topic
4. Displays insights and patterns
5. Helps optimize study routine

### Features
- **Automatic Tracking**: No manual logging required
- **Topic Breakdown**: Time spent per subject
- **Pattern Recognition**: Identifies study habits
- **Optimization Insights**: Learn when you study most effectively
- **Visual Reports**: Charts and graphs of study time

### Tracked Activities
- Analysis page time
- Math solver time
- Chat session time
- Flashcard study time
- Quiz completion time

### Technical Details
- **Tracking Method**: Page visibility and focus detection
- **Storage**: Local and cloud sync
- **Privacy**: User data only, not shared

---

# PLATFORM INFORMATION

## iOS (Native App)

### Requirements
- **iOS Version**: 14.0 or later
- **Devices**: iPhone and iPad
- **App Store**: Available for download
- **Bundle ID**: com.clarifyit.app

### Features
- **Native Performance**: Optimized for iOS
- **Apple Sign-In**: Native authentication
- **Push Notifications**: (Future feature)
- **Dark Mode**: Full support
- **Safe Area**: Proper iPhone notch/status bar handling
- **Native UI**: Uses Material Design adapted for iOS

### Technical Stack
- **Framework**: React + Capacitor
- **Build Tool**: Xcode
- **Deployment**: App Store Connect
- **RevenueCat**: Native iOS SDK integration

---

## Android (Native App)

### Requirements
- **Android Version**: 8.0 (Oreo) or later
- **Devices**: Phones and tablets
- **Google Play**: Available for download

### Features
- **Native Performance**: Optimized for Android
- **Google Sign-In**: Native authentication
- **Material Design**: Native Android UI components
- **Dark Mode**: Full support
- **Back Button**: Proper navigation handling

### Technical Stack
- **Framework**: React + Capacitor
- **Build Tool**: Android Studio
- **Deployment**: Google Play Console
- **RevenueCat**: Native Android SDK integration

---

## Web (Responsive Web App)

### Requirements
- **Browsers**: Chrome, Safari, Firefox, Edge (latest versions)
- **Devices**: Desktop, tablet, mobile browsers
- **Internet**: Required for AI features

### Features
- **Responsive Design**: Works on all screen sizes
- **PWA Support**: Can be installed as web app
- **Cross-Platform**: Same features as mobile apps
- **Browser Auth**: OAuth for Google/Apple sign-in

### Technical Stack
- **Framework**: React + Vite
- **Hosting**: Static site hosting (Hostinger)
- **Deployment**: Build and upload static files
- **Domain**: clarifyit.app

### Access
- **URL**: https://clarifyit.app
- **Mobile Browser**: Full functionality
- **Desktop Browser**: Optimized experience

---

# SUBSCRIPTION TIERS & PRICING

## Free Plan

### Price
- **Monthly**: $0.00
- **Annual**: $0.00

### Features Included
- **1 Study Toolkit** per month
- **2 Math Problems** per month (text input only, no images)
- **2 Chat Messages** per month
- **Up to 5 Flashcards** per toolkit
- **Up to 5 Quiz Questions** per toolkit
- **Basic Features**: All core functionality
- **Project History**: Save and access projects
- **Study Goals**: Set and track goals
- **Time Tracking**: Automatic study time tracking

### Limitations
- No audio transcription
- No image upload for math problems
- No visual diagrams for math
- Limited flashcard/quiz generation
- Limited monthly usage

### Best For
- Students trying ClarifyIt for the first time
- Light users who need occasional help
- Testing the app before upgrading

---

## Pro Plan

### Price
- **Monthly**: $14.99/month
- **Annual**: $119/year (Save 34% = $9.92/month)
- **Annual Savings**: $60 per year compared to monthly

### Features Included
- **6 Study Toolkits** per month
- **8 Math Problems** per month
  - Includes visual diagrams and explanations
  - Image upload support
  - Photo recognition for problems
- **6 Chat Sessions** per month
- **Up to 50 Flashcards** per toolkit
- **Up to 50 Quiz Questions** per toolkit
- **Audio Transcription**: Convert lectures to text
  - Supports MP3, M4A, WAV
  - Automatic transcription
  - Export transcriptions as PDF
- **Priority Processing**: Faster AI analysis
- **Dark Mode**: Full dark mode support
- **All Free Features**: Everything from Free plan

### Best For
- Regular students managing multiple courses
- Students who need audio transcription
- Users who want more study tools per month
- Students preparing for exams

### Value Proposition
- **Cost per Toolkit**: $2.50/monthly or $1.65/annual
- **Cost per Math Problem**: $1.87/monthly or $1.24/annual
- **Audio Transcription**: Unlimited (within reasonable limits)

---

## Premium Plan

### Price
- **Monthly**: $19.99/month
- **Annual**: $199/year (Save 17% = $16.58/month)
- **Annual Savings**: $40 per year compared to monthly

### Features Included
- **12 Study Toolkits** per month
- **20 Math Problems** per month
  - Priority processing
  - All visual features
  - Image upload support
- **Unlimited Chat**: Ask as many questions as needed
  - No message limits
  - Priority responses
  - Extended context
- **Up to 100 Flashcards** per toolkit
- **Up to 100 Quiz Questions** per toolkit
- **Audio Transcription**: Unlimited
- **Priority Support**: Faster customer service
- **Advanced Features**: All Pro features plus more
- **All Pro Features**: Everything from Pro plan

### Best For
- Power users and serious students
- Graduate students working on theses
- Students managing heavy course loads
- Users who need unlimited AI tutoring
- Professional students studying for certifications

### Value Proposition
- **Cost per Toolkit**: $1.67/monthly or $1.38/annual
- **Cost per Math Problem**: $1.00/monthly or $0.83/annual
- **Unlimited Chat**: Best value for heavy users
- **Maximum Flexibility**: Highest limits on all features

---

## Subscription Management

### Payment Methods
- **iOS**: In-App Purchase via App Store
- **Android**: In-App Purchase via Google Play
- **Web**: Credit card via Stripe (future)

### Billing
- **Auto-Renewal**: Enabled by default
- **Cancellation**: Can cancel anytime
- **Refunds**: Per platform policies (App Store/Play Store)
- **Proration**: Automatic when upgrading/downgrading

### Subscription Features
- **Pause Option**: Temporarily pause subscription (Premium feature)
- **Downgrade**: Can downgrade to lower tier
- **Upgrade**: Can upgrade anytime
- **Restore Purchases**: Recover subscriptions on new devices

### RevenueCat Integration
- **Cross-Platform**: Unified subscription management
- **Webhooks**: Automatic subscription updates
- **Analytics**: Subscription metrics and insights
- **Customer Support**: RevenueCat dashboard for support

---

# TECHNICAL SPECIFICATIONS

## AI Models & Providers

### Analysis Feature
- **Primary Model**: GPT-4o-mini (via OpenRouter)
- **Input Cost**: $0.15 per 1M tokens
- **Output Cost**: $0.60 per 1M tokens
- **Average Tokens**: ~4,600 per analysis
- **Average Cost**: ~$0.00159 per analysis

### Math Solver
- **Simple Problems**: GPT-4o-mini (via OpenRouter)
- **Visual Problems**: GPT-4o-mini (via OpenRouter)
- **Average Tokens**: ~1,880 per problem
- **Average Cost**: ~$0.000633 per problem

### Chat Assistant
- **Regular Chat**: GPT-4o-mini (via OpenRouter)
- **Math Projects**: Qwen 2.5 Math 72B (via OpenRouter)
- **Average Tokens**: ~1,600 per message
- **Average Cost**: ~$0.000375 per message

### Audio Transcription
- **Primary**: Groq Whisper V3 Turbo (Free tier available)
- **Fallback**: OpenAI Whisper ($0.006 per minute)
- **Average File**: 10 minutes
- **Average Cost**: $0.00 (free tier) or $0.06 (paid)

### Study Schedules
- **Model**: GPT-4o-mini (via OpenRouter)
- **Average Tokens**: ~400 per schedule
- **Average Cost**: ~$0.0001275 per schedule

## Backend Infrastructure

### Supabase
- **Database**: PostgreSQL
- **Authentication**: Supabase Auth (OAuth + Email)
- **Storage**: Supabase Storage (profile photos)
- **Edge Functions**: Deno runtime for AI processing
- **Real-time**: WebSocket subscriptions
- **Analytics**: Custom event tracking

### API Endpoints
- **Analysis**: `/functions/analyze` (POST)
- **Math**: `/functions/analyze` (mode: math)
- **Webhooks**: `/functions/revenuecat-webhook` (POST)

### File Processing
- **PDF**: unpdf library (serverless PDF.js)
- **Spreadsheets**: xlsx library (Excel/CSV parsing)
- **Images**: Base64 encoding for vision models
- **Audio**: Groq/OpenAI Whisper API

## Frontend Technology

### Framework
- **React**: 18.x with TypeScript
- **Vite**: Build tool and dev server
- **React Router**: Client-side routing
- **Capacitor**: Native mobile wrapper

### UI Components
- **Material Design**: Material Symbols icons
- **Custom CSS**: Responsive design
- **Dark Mode**: Full theme support
- **Animations**: CSS transitions and transforms

### State Management
- **React Context**: Global app state
- **Local Storage**: Persistence
- **Supabase**: Real-time sync

## Security

### Authentication
- **OAuth Providers**: Apple, Google
- **Session Management**: JWT tokens
- **Nonce Validation**: SHA-256 hex encoding for Apple
- **Deep Linking**: Custom URL scheme (clarifyit://)

### Data Protection
- **Encryption**: HTTPS in transit, encryption at rest
- **Privacy**: User data not shared with third parties
- **Account Deletion**: Full data removal available
- **GDPR Compliance**: User rights respected

### API Security
- **API Keys**: Environment variables (not exposed)
- **Rate Limiting**: Per-user limits enforced
- **Input Validation**: File size and type checks
- **Error Handling**: No sensitive data in errors

---

# USER EXPERIENCE & WORKFLOWS

## New User Onboarding

### Step 1: Download & Sign Up
1. Download from App Store or Google Play
2. Open app and see landing page
3. Tap "Sign Up Free"
4. Choose authentication method:
   - **Apple Sign-In**: Native iOS/Android flow
   - **Google Sign-In**: OAuth flow
5. Account created automatically

### Step 2: First Analysis
1. Navigate to Analysis page
2. Type notes or upload file
3. Configure settings:
   - Flashcard count (3-5 for Free)
   - Quiz question count (3-5 for Free)
   - Difficulty level (Easy/Medium/Hard)
   - Language (English/Spanish/Arabic/French)
4. Tap "Generate Learning Toolkit"
5. Wait 30-60 seconds for processing
6. Review generated summary, key points
7. Save as project (optional naming)

### Step 3: Explore Features
1. **Flashcards**: Tap to flip, study terms
2. **Quiz**: Answer questions, see feedback
3. **Chat**: Ask questions about the material
4. **Math**: Try solving a problem
5. **History**: View saved projects

### Step 4: Set Goals
1. Navigate to Dashboard
2. Set weekly study goals
3. Track progress as you use the app

---

## Analysis Workflow

### Input Phase
1. **Text Input**: Type or paste notes (up to 15,000 chars)
2. **File Upload**: Add PDF, image, spreadsheet, or audio
3. **Multiple Files**: Can combine different formats
4. **Settings**: Configure flashcard/quiz counts and difficulty

### Processing Phase
1. **File Processing**: 
   - PDF: Text extraction via unpdf
   - Images: Base64 encoding for vision
   - Spreadsheets: xlsx parsing
   - Audio: Whisper transcription
2. **AI Analysis**: GPT-4o-mini processes content
3. **Generation**: Creates summary, key points, flashcards, quiz
4. **Progress Indicator**: Shows percentage (0-100%)

### Output Phase
1. **Summary**: 3-4 sentence overview
2. **Key Points**: 5 bullet points
3. **Flashcards**: Generated terms and definitions
4. **Quiz**: Multiple-choice questions with explanations
5. **Save Option**: Name and save as project

### Post-Analysis
1. **Study Flashcards**: Review terms
2. **Take Quiz**: Test knowledge
3. **Chat**: Ask questions
4. **Save Project**: Access later from History

---

## Math Solver Workflow

### Input Phase
1. **Choose Mode**: Solver or Practice
2. **Solver Mode**:
   - Type problem in text
   - OR upload photo of problem
   - Can combine text + image
3. **Practice Mode**:
   - Select grade level (1st Grade - College)
   - OR select subject (Algebra, Geometry, etc.)

### Processing Phase
1. **Problem Recognition**: AI identifies problem type
2. **Visual Detection**: Determines if diagram needed
3. **Solution Generation**: Step-by-step solution
4. **Visual Creation**: SVG diagram (if needed, Pro/Premium)
5. **Practice Problems**: Generate similar problems

### Output Phase
1. **Recognized Problem**: Restated clearly
2. **Final Answer**: With units if applicable
3. **Solution Steps**: Detailed explanations
4. **Key Concepts**: Tags for learning
5. **Visual Explanation**: SVG diagram (Pro/Premium)
6. **Practice Problems**: 5 similar problems

### Post-Solution
1. **Review Steps**: Understand each step
2. **Study Concepts**: Review key concepts
3. **Practice**: Try practice problems
4. **Save Project**: Save solution for later
5. **Chat**: Ask questions about the solution

---

## Chat Workflow

### Prerequisites
- Must have analyzed a project OR
- Must have solved a math problem

### Starting Chat
1. Navigate to Chat page
2. Select project from dropdown (if multiple)
3. Chat interface loads with project context

### Asking Questions
1. Type question in input field
2. Tap send or press Enter
3. AI processes question with project context
4. Response appears in chat
5. Can ask follow-up questions

### Chat Features
- **Context Awareness**: Remembers project content
- **Visual Explanations**: SVG diagrams for math (Pro/Premium)
- **Transparency**: Labels AI-generated content
- **History**: Maintains conversation context
- **Unlimited**: Premium users have no limits

### Best Practices
- Ask specific questions
- Reference project content
- Ask follow-ups for deeper understanding
- Use for clarifications and explanations

---

# TARGET AUDIENCE & USE CASES

## Primary Target Audience

### High School Students
**Needs:**
- Exam preparation
- Homework help
- Study organization
- Quick understanding of complex topics

**Use Cases:**
- Analyze textbook chapters before tests
- Solve math homework problems
- Create flashcards for vocabulary
- Practice with quizzes before exams
- Get help understanding difficult concepts

**Ideal Plan:** Pro or Premium (for multiple subjects)

---

### College Students
**Needs:**
- Multiple course management
- Research paper analysis
- Lecture note organization
- Exam preparation across subjects

**Use Cases:**
- Transcribe and analyze lecture recordings
- Process research papers for papers
- Solve calculus and advanced math problems
- Create study guides for finals
- Organize notes from multiple classes

**Ideal Plan:** Premium (for unlimited chat and more toolkits)

---

### Graduate Students
**Needs:**
- Thesis research analysis
- Complex problem solving
- Literature review assistance
- Deep understanding of specialized topics

**Use Cases:**
- Analyze academic papers for literature reviews
- Solve advanced math/statistics problems
- Create comprehensive study materials
- Get detailed explanations of complex concepts
- Organize research findings

**Ideal Plan:** Premium (for heavy usage and unlimited chat)

---

### Professional Students
**Needs:**
- Certification exam preparation
- Continuing education
- Professional development materials
- Quick knowledge updates

**Use Cases:**
- Analyze training materials
- Create study guides for certifications
- Solve technical problems
- Review professional literature
- Prepare for licensing exams

**Ideal Plan:** Pro or Premium (depending on usage)

---

### Lifelong Learners
**Needs:**
- Self-paced learning
- Topic exploration
- Skill development
- Knowledge organization

**Use Cases:**
- Analyze online course materials
- Create learning resources
- Solve problems in new subjects
- Organize learning progress
- Track study time and goals

**Ideal Plan:** Free or Pro (depending on commitment)

---

## Subject-Specific Use Cases

### Science (Biology, Chemistry, Physics)
- **Analysis**: Process lab reports, research papers
- **Math**: Solve chemistry equations, physics problems
- **Flashcards**: Memorize formulas, definitions
- **Quizzes**: Test understanding of concepts

### Mathematics
- **Solver**: Step-by-step problem solutions
- **Practice**: Grade-appropriate problems
- **Visual**: Geometry diagrams and graphs
- **Chat**: Get help with difficult concepts

### History & Social Studies
- **Analysis**: Summarize historical documents
- **Flashcards**: Memorize dates, events, people
- **Quizzes**: Test knowledge of periods
- **Chat**: Understand historical context

### Literature & Language Arts
- **Analysis**: Summarize novels, poems, essays
- **Flashcards**: Vocabulary and literary terms
- **Quizzes**: Test comprehension
- **Chat**: Discuss themes and analysis

### Business & Economics
- **Analysis**: Process case studies, reports
- **Math**: Solve financial problems
- **Flashcards**: Business terminology
- **Quizzes**: Test economic concepts

### Computer Science
- **Analysis**: Process technical documentation
- **Math**: Algorithm complexity, statistics
- **Flashcards**: Programming concepts
- **Quizzes**: Test technical knowledge

---

# COMPETITIVE ADVANTAGES

## 1. All-in-One Solution
**Competitive Edge:** Most apps focus on one feature (flashcards OR math solver OR notes). ClarifyIt combines everything.

**Benefits:**
- No need to switch between multiple apps
- Unified study experience
- All data in one place
- Consistent interface

---

## 2. AI-Powered Analysis
**Competitive Edge:** Automatic generation of summaries, flashcards, and quizzes from any material.

**Benefits:**
- Saves hours of manual work
- Consistent quality
- Adapts to any subject
- Multi-format support

---

## 3. Multi-Format Support
**Competitive Edge:** Supports text, PDF, images, spreadsheets, AND audio (transcription).

**Benefits:**
- Works with any study material
- No need to convert files
- Audio transcription unique feature
- Handles real-world study scenarios

---

## 4. Step-by-Step Math Teaching
**Competitive Edge:** Doesn't just give answers—teaches the process.

**Benefits:**
- Learn concepts, not just answers
- Visual explanations for geometry
- Practice problems for reinforcement
- Understand problem-solving methods

---

## 5. Context-Aware AI Chat
**Competitive Edge:** Chat understands your specific study materials, not generic responses.

**Benefits:**
- Personalized help
- Answers based on YOUR materials
- Transparent about source material
- Visual diagrams for math questions

---

## 6. Affordable Pricing
**Competitive Edge:** Lower cost than competitors with more features.

**Benefits:**
- Free tier for trying
- Pro at $14.99/month (vs competitors at $20-30)
- Premium at $19.99/month (vs competitors at $30-40)
- Annual plans save 17-34%

---

## 7. Cross-Platform Sync
**Competitive Edge:** Works on iOS, Android, and Web with full sync.

**Benefits:**
- Access from any device
- Seamless switching
- No data loss
- Study anywhere

---

## 8. Privacy-Focused
**Competitive Edge:** No data sharing, full user control, account deletion.

**Benefits:**
- Your data stays private
- No third-party sharing
- GDPR compliant
- User in control

---

# FILE FORMAT SUPPORT

## Text Input
- **Format**: Plain text
- **Max Length**: 15,000 characters
- **Input Methods**: 
  - Direct typing
  - Paste from clipboard
  - Copy from documents
- **Use Cases**: Notes, essays, articles

---

## PDF Documents
- **Formats**: .pdf
- **Max Size**: 45MB
- **Types Supported**:
  - Text-based PDFs (extracted via unpdf)
  - Scanned PDFs (may need OCR, limited support)
- **Processing**: Text extraction using unpdf library
- **Use Cases**: Textbooks, handouts, research papers, study guides

---

## Images
- **Formats**: .png, .jpg, .jpeg
- **Max Size**: 45MB
- **Processing**: 
  - Base64 encoding
  - Vision model analysis (GPT-4o-mini)
  - OCR for text extraction
- **Use Cases**: 
  - Photos of notes
  - Whiteboard photos
  - Diagrams and charts
  - Handwritten notes
  - Math problem photos

---

## Spreadsheets
- **Formats**: .xlsx, .csv
- **Max Size**: 45MB
- **Processing**: 
  - xlsx library parsing
  - CSV text extraction
  - Multi-sheet support
- **Use Cases**: 
  - Data analysis
  - Research data
  - Statistical information
  - Tabular content

---

## Audio Files
- **Formats**: .mp3, .m4a, .wav
- **Max Size**: 100MB
- **Processing**: 
  - Groq Whisper V3 Turbo (primary)
  - OpenAI Whisper (fallback)
  - Automatic transcription
  - Export as PDF
- **Availability**: Pro and Premium only
- **Use Cases**: 
  - Lecture recordings
  - Podcasts
  - Audio notes
  - Voice memos

---

# LANGUAGE SUPPORT

## Supported Languages

### English
- **Full Support**: All features
- **Analysis**: Summaries, flashcards, quizzes
- **Math**: Problem solving, explanations
- **Chat**: AI responses
- **UI**: Complete interface

### Spanish
- **Full Support**: All features
- **Analysis**: Summaries, flashcards, quizzes
- **Math**: Problem solving, explanations
- **Chat**: AI responses
- **UI**: Complete interface

### Arabic
- **Full Support**: All features
- **Analysis**: Summaries, flashcards, quizzes
- **Math**: Problem solving, explanations
- **Chat**: AI responses
- **UI**: Complete interface

### French
- **Full Support**: All features
- **Analysis**: Summaries, flashcards, quizzes
- **Math**: Problem solving, explanations
- **Chat**: AI responses
- **UI**: Complete interface

## Language Selection
- **Settings**: User can select preferred language
- **Per-Project**: Language set during analysis
- **Chat**: Responds in selected language
- **Math**: Explanations in selected language
- **UI**: Interface language (future feature)

## Language Features
- **Automatic Detection**: AI can detect input language
- **Consistent Output**: All generated content in selected language
- **Translation**: Can process materials in any language
- **Multilingual Support**: Handle mixed-language content

---

# SECURITY & PRIVACY

## Data Security

### Encryption
- **In Transit**: HTTPS/TLS for all communications
- **At Rest**: Encrypted database storage
- **API Keys**: Environment variables, never exposed
- **File Uploads**: Secure temporary storage

### Authentication
- **OAuth**: Secure Apple and Google sign-in
- **Session Management**: JWT tokens with expiration
- **Nonce Validation**: SHA-256 hex encoding for Apple
- **Deep Linking**: Secure custom URL scheme

### Data Storage
- **Database**: Supabase PostgreSQL (encrypted)
- **Files**: Supabase Storage (private buckets)
- **Local Storage**: Encrypted where possible
- **Backups**: Automatic encrypted backups

---

## Privacy Protection

### Data Collection
- **Minimal**: Only necessary data collected
- **User Control**: Users decide what to upload
- **No Tracking**: No third-party analytics
- **Anonymized**: Analytics data anonymized

### Data Usage
- **Purpose-Limited**: Data used only for app functionality
- **No Sharing**: Study materials not shared with third parties
- **No Selling**: Personal information never sold
- **User Ownership**: Users own their data

### User Rights
- **Access**: Users can access their data
- **Deletion**: Full account deletion available
- **Export**: Can export transcriptions (audio)
- **Control**: Full control over data

### Compliance
- **GDPR**: European data protection compliance
- **CCPA**: California privacy law compliance
- **COPPA**: Children's privacy protection (13+)
- **Transparency**: Clear privacy policy

---

## Account Security

### Authentication Methods
- **Apple Sign-In**: Native iOS/Android flow
- **Google Sign-In**: OAuth flow
- **Secure**: Industry-standard protocols

### Session Security
- **Auto-Logout**: Sessions expire after inactivity
- **Token Refresh**: Automatic token renewal
- **Secure Storage**: Tokens stored securely

### Account Management
- **Password**: Not required (OAuth only)
- **Recovery**: Via OAuth provider
- **Deletion**: Full data removal on request

---

# TESTING SCENARIOS

## Analysis Feature Testing

### Text Input
1. **Short Text** (100 words)
   - Input: Biology notes on cell structure
   - Expected: Summary, 5 key points, flashcards, quiz
   - Verify: All content generated correctly

2. **Long Text** (5,000 words)
   - Input: History chapter on World War II
   - Expected: Comprehensive summary, detailed key points
   - Verify: Content quality maintained

3. **Mixed Language** (English + Spanish)
   - Input: Bilingual notes
   - Expected: Handles both languages
   - Verify: Output in selected language

### PDF Upload
1. **Text-Based PDF**
   - Upload: Textbook chapter PDF
   - Expected: Text extracted, analyzed
   - Verify: Summary matches content

2. **Scanned PDF**
   - Upload: Scanned document
   - Expected: OCR attempt, may need conversion
   - Verify: Handles gracefully with message

### Image Upload
1. **Photo of Notes**
   - Upload: Photo of handwritten notes
   - Expected: Text extracted via OCR
   - Verify: Content recognized and analyzed

2. **Whiteboard Photo**
   - Upload: Photo of whiteboard
   - Expected: Text and diagrams recognized
   - Verify: Key information extracted

### Audio Upload (Pro/Premium)
1. **Lecture Recording**
   - Upload: 10-minute MP3 lecture
   - Expected: Transcription, then analysis
   - Verify: Text accurate, summary generated

2. **Podcast**
   - Upload: Educational podcast episode
   - Expected: Full transcription
   - Verify: Export as PDF works

### Spreadsheet Upload
1. **Excel File**
   - Upload: Research data spreadsheet
   - Expected: Data extracted, analyzed
   - Verify: Content included in analysis

2. **CSV File**
   - Upload: Statistical data CSV
   - Expected: Data parsed correctly
   - Verify: Summary includes data insights

---

## Math Solver Testing

### Text Input
1. **Simple Algebra**
   - Input: "Solve for x: 2x + 5 = 13"
   - Expected: Step-by-step solution
   - Verify: Correct answer, clear steps

2. **Geometry Problem**
   - Input: "Find the area of a circle with radius 5"
   - Expected: Solution with formula, visual diagram (Pro/Premium)
   - Verify: Correct calculation, diagram accurate

3. **Calculus Problem**
   - Input: "Find the derivative of x^2 + 3x"
   - Expected: Detailed solution with rules
   - Verify: Correct derivative, explanation clear

### Image Input
1. **Photo of Problem**
   - Upload: Photo of algebra problem
   - Expected: Problem recognized, solved
   - Verify: OCR accurate, solution correct

2. **Handwritten Problem**
   - Upload: Photo of handwritten math
   - Expected: Recognition and solution
   - Verify: Handwriting recognized (may vary)

### Practice Mode
1. **Grade Level**
   - Select: "3rd Grade"
   - Expected: Age-appropriate problems
   - Verify: Difficulty matches grade

2. **Subject Category**
   - Select: "Algebra"
   - Expected: Algebra problems
   - Verify: Problems relevant to category

---

## Chat Feature Testing

### Regular Project Chat
1. **Question About Summary**
   - Question: "What is the main point of this material?"
   - Expected: Answer based on project summary
   - Verify: Response accurate, references material

2. **Clarification Request**
   - Question: "Can you explain this concept in simpler terms?"
   - Expected: Simplified explanation
   - Verify: Explanation clear and helpful

3. **Follow-Up Question**
   - Question 1: "What is photosynthesis?"
   - Question 2: "How does it relate to cellular respiration?"
   - Expected: Context-aware follow-up
   - Verify: Maintains conversation context

### Math Project Chat
1. **Geometry Question**
   - Question: "Can you draw a diagram of this triangle?"
   - Expected: SVG diagram generated
   - Verify: Diagram accurate, displays correctly

2. **Concept Explanation**
   - Question: "Why do we use this formula?"
   - Expected: Detailed explanation
   - Verify: Explanation educational

---

## Subscription Testing

### Free Tier Limits
1. **Analysis Limit**
   - Action: Create 2nd analysis in month
   - Expected: Upgrade prompt
   - Verify: Limit enforced correctly

2. **Math Limit**
   - Action: Solve 3rd math problem
   - Expected: Upgrade prompt
   - Verify: Limit enforced correctly

3. **Chat Limit**
   - Action: Send 3rd chat message
   - Expected: Upgrade prompt
   - Verify: Limit enforced correctly

### Pro Tier Features
1. **Audio Transcription**
   - Action: Upload audio file
   - Expected: Transcription works
   - Verify: Feature accessible

2. **Image Math Upload**
   - Action: Upload photo for math
   - Expected: Works correctly
   - Verify: Feature accessible

3. **Visual Diagrams**
   - Action: Solve geometry problem
   - Expected: SVG diagram shown
   - Verify: Diagram displays

### Premium Tier Features
1. **Unlimited Chat**
   - Action: Send 50+ messages
   - Expected: No limit reached
   - Verify: Unlimited access works

2. **Higher Limits**
   - Action: Create 13th toolkit
   - Expected: Upgrade prompt (12 limit)
   - Verify: Limits correct

---

# CLIENT-FACING INFORMATION

## For Potential Clients/Partners

### What ClarifyIt Offers
ClarifyIt is a comprehensive AI-powered study platform that helps students learn more efficiently. We provide:

1. **Advanced AI Technology**: GPT-4o-mini and specialized models
2. **Multi-Format Support**: Text, PDF, images, audio, spreadsheets
3. **Comprehensive Features**: Analysis, math solving, chat, flashcards, quizzes
4. **Cross-Platform**: iOS, Android, Web
5. **Affordable Pricing**: Competitive with better value

### Business Model
- **Freemium**: Free tier for user acquisition
- **Subscription**: Pro ($14.99/month) and Premium ($19.99/month)
- **Annual Plans**: 17-34% savings
- **High Margins**: 97-99% profit margins on paid tiers

### Market Opportunity
- **Target Market**: Students (high school, college, graduate)
- **Market Size**: Global education technology market
- **Competitive Advantage**: All-in-one solution vs. single-feature apps
- **Scalability**: Low AI costs enable high user growth

### Technical Capabilities
- **AI Models**: GPT-4o-mini, Qwen Math, Whisper
- **Infrastructure**: Supabase backend, scalable architecture
- **Security**: Enterprise-grade encryption and privacy
- **Performance**: Fast processing, real-time sync

### Partnership Opportunities
- **Educational Institutions**: Bulk licensing, custom features
- **Content Providers**: Integration with educational content
- **Technology Partners**: API access, white-label options
- **Distribution**: App Store, Google Play, web presence

---

## For Investors

### Value Proposition
ClarifyIt addresses a $250B+ global edtech market with an AI-powered solution that:
- Saves students hours of study time
- Improves learning outcomes
- Provides affordable access to AI tutoring
- Scales efficiently with low marginal costs

### Key Metrics
- **Unit Economics**: $0.00361/month per free user, $0.01685/month per Pro user
- **Profit Margins**: 97-99% on paid subscriptions
- **Scalability**: Can support 10,000+ users for ~$100-250/month in AI costs
- **Growth Potential**: Freemium model enables viral growth

### Competitive Moat
- **Technology**: Advanced AI integration
- **Features**: Comprehensive all-in-one solution
- **User Experience**: Intuitive, cross-platform
- **Data**: User study patterns and preferences

### Growth Strategy
- **User Acquisition**: Free tier, App Store optimization
- **Retention**: High-value features, progress tracking
- **Monetization**: Subscription upgrades, annual plans
- **Expansion**: New subjects, languages, features

---

# MARKETING MESSAGING

## Core Messages

### Primary Message
**"Study Smarter, Not Harder"**

ClarifyIt helps students learn more efficiently by using AI to transform study materials into powerful learning tools in seconds, not hours.

### Key Benefits
1. **Save Time**: Get summaries and study tools in seconds
2. **Understand Better**: Break down complex topics into digestible pieces
3. **Remember More**: Flashcards and quizzes improve retention
4. **Get Help**: AI tutor answers questions 24/7
5. **Track Progress**: See your learning improve over time

### Emotional Appeals
- **Relief**: "Finally, an app that does the heavy lifting"
- **Confidence**: "Feel prepared for any exam"
- **Efficiency**: "Study in half the time"
- **Success**: "Ace your exams with AI-powered tools"

---

## Marketing Channels

### App Store Optimization
- **Keywords**: study, learning, AI, education, flashcards, quiz, math solver, student, tutor
- **Screenshots**: Feature highlights, before/after, use cases
- **Video**: Demo of key features
- **Reviews**: Encourage satisfied users to review

### Social Media
- **Platforms**: Instagram, TikTok, Twitter/X, Facebook
- **Content**: Study tips, feature highlights, user testimonials
- **Hashtags**: #StudyApp #AI #Education #StudentLife #ClarifyIt
- **Influencers**: Partner with study influencers

### Content Marketing
- **Blog**: Study tips, feature guides, success stories
- **YouTube**: Tutorials, demos, study techniques
- **Email**: Newsletter with tips and updates
- **Webinars**: Study strategy sessions

### Partnerships
- **Schools**: Pilot programs, bulk licensing
- **Study Groups**: Community partnerships
- **Tutors**: Referral programs
- **Educational Content**: Co-marketing opportunities

---

## Sales Materials

### Elevator Pitch (30 seconds)
"ClarifyIt is an AI-powered study app that transforms any study material—notes, PDFs, images, or audio—into summaries, flashcards, and quizzes in seconds. It also solves math problems step-by-step and provides an AI tutor that understands your materials. Think of it as having a personal study assistant that works 24/7, available on iOS, Android, and Web for free to try, with Pro plans starting at $14.99/month."

### One-Pager Highlights
- **Problem**: Students waste hours creating study materials manually
- **Solution**: AI automatically generates everything in seconds
- **Features**: Analysis, math solver, chat, flashcards, quizzes
- **Pricing**: Free tier + Pro ($14.99) + Premium ($19.99)
- **Platforms**: iOS, Android, Web
- **CTA**: Download and try free

### Demo Script
1. **Hook**: "How many hours do you spend creating flashcards and study guides?"
2. **Problem**: Show manual process (slow, tedious)
3. **Solution**: Demo ClarifyIt analysis (fast, automatic)
4. **Features**: Show math solver, chat, flashcards
5. **Value**: Emphasize time saved and better results
6. **CTA**: "Try it free, upgrade if you love it"

---

# FEATURE DEEP DIVES

## Analysis Feature - Technical Deep Dive

### AI Processing Pipeline
1. **Input Processing**
   - Text: Direct tokenization
   - PDF: unpdf extraction → tokenization
   - Images: Base64 encoding → vision model
   - Spreadsheets: xlsx parsing → text extraction
   - Audio: Whisper transcription → text

2. **Content Aggregation**
   - Combine all extracted text
   - Summarize attachments
   - Build comprehensive prompt

3. **AI Analysis**
   - Model: GPT-4o-mini
   - Prompt: Structured analysis request
   - Output: JSON with summary, key points, flashcards, quiz

4. **Post-Processing**
   - Validate JSON structure
   - Extract components
   - Format for display
   - Save to database

### Token Usage Breakdown
- **Input**: ~2,600 tokens (prompt + content)
- **Output**: ~2,000 tokens (summary + flashcards + quiz)
- **Total**: ~4,600 tokens per analysis
- **Cost**: ~$0.00159 per analysis

### Quality Assurance
- **JSON Validation**: Ensures structured output
- **Content Checks**: Verifies non-empty responses
- **Error Handling**: Graceful fallbacks
- **User Feedback**: Progress indicators

---

## Math Solver - Technical Deep Dive

### Problem Recognition
1. **Input Analysis**
   - Text: Natural language processing
   - Image: OCR + vision model
   - Combined: Merge text and image data

2. **Problem Classification**
   - Detect problem type (algebra, geometry, etc.)
   - Identify if visual explanation needed
   - Determine complexity level

3. **Model Selection**
   - Simple: GPT-4o-mini
   - Visual: GPT-4o-mini (with vision)
   - Complex: GPT-4o-mini (extended context)

### Solution Generation
1. **Step Decomposition**
   - Break into logical steps
   - Identify key operations
   - Plan solution path

2. **Explanation Creation**
   - Write clear step descriptions
   - Include formulas and rules
   - Add educational context

3. **Visual Generation** (Pro/Premium)
   - Create SVG diagrams
   - Label components
   - Match app theme colors

### Practice Problem Generation
1. **Grade Level Matching**
   - Select appropriate difficulty
   - Use grade-appropriate concepts
   - Maintain educational value

2. **Problem Variety**
   - Generate 5 different problems
   - Cover related concepts
   - Vary complexity

---

## Chat Feature - Technical Deep Dive

### Context Management
1. **Project Context**
   - Load project summary and key points
   - Include math solution (if math project)
   - Maintain conversation history

2. **Message Processing**
   - Combine context + history + question
   - Send to appropriate model
   - Generate response

3. **Response Handling**
   - Parse JSON (if structured)
   - Extract text and visuals
   - Display to user

### Model Routing
- **Regular Projects**: GPT-4o-mini
- **Math Projects**: Qwen 2.5 Math 72B
- **Visual Questions**: GPT-4o-mini (with SVG generation)

### Transparency Features
- **Source Labeling**: "[AI-GENERATED CONTENT]" prefix
- **Context Indication**: Shows when using project materials
- **Clarity**: Explains reasoning

---

# APPENDICES

## Appendix A: Technical Stack Summary

### Frontend
- React 18.x + TypeScript
- Vite build tool
- React Router
- Capacitor (iOS/Android)
- Material Design icons

### Backend
- Supabase (PostgreSQL, Auth, Storage)
- Deno Edge Functions
- OpenRouter API
- Groq API (Whisper)
- OpenAI API (Whisper fallback)

### AI Models
- GPT-4o-mini (analysis, math, chat)
- Qwen 2.5 Math 72B (math chat)
- Groq Whisper V3 Turbo (audio)
- OpenAI Whisper (audio fallback)

### Payment
- RevenueCat (subscription management)
- App Store (iOS)
- Google Play (Android)
- Stripe (web, future)

---

## Appendix B: File Size Limits

- **Text Input**: 15,000 characters
- **PDF Files**: 45MB
- **Image Files**: 45MB
- **Spreadsheet Files**: 45MB
- **Audio Files**: 100MB (Pro/Premium only)

---

## Appendix C: Supported File Types

### Documents
- PDF (.pdf)

### Images
- PNG (.png)
- JPEG (.jpg, .jpeg)

### Spreadsheets
- Excel (.xlsx)
- CSV (.csv)

### Audio
- MP3 (.mp3)
- M4A (.m4a)
- WAV (.wav)

---

## Appendix D: Subscription Limits Summary

| Feature | Free | Pro | Premium |
|---------|------|-----|---------|
| Study Toolkits/month | 1 | 6 | 12 |
| Math Problems/month | 2 | 8 | 20 |
| Chat Messages/month | 2 | 6 | Unlimited |
| Flashcards per toolkit | 3-5 | 5-50 | 10-100 |
| Quiz Questions per toolkit | 3-5 | 5-50 | 10-100 |
| Audio Transcription | ❌ | ✅ | ✅ |
| Math Image Upload | ❌ | ✅ | ✅ |
| Visual Diagrams | ❌ | ✅ | ✅ |

---

## Appendix E: Language Support Details

### Fully Supported Languages
1. **English** - Complete interface and AI responses
2. **Spanish** - Complete interface and AI responses
3. **Arabic** - Complete interface and AI responses
4. **French** - Complete interface and AI responses

### Language Features
- Input in any language (AI can process)
- Output in selected language
- UI language (future: full localization)
- Chat responses in selected language
- Math explanations in selected language

---

## Appendix F: Cost Breakdown Reference

### Per-User Monthly Costs (Average Usage)
- **Free User**: $0.00361/month
- **Pro User**: $0.01685/month (free audio) or $0.13685/month (paid audio)
- **Premium User**: $0.05049/month (free audio) or $0.35049/month (paid audio)

### Per-Feature Costs
- **Analysis**: ~$0.00159 per analysis
- **Math Problem**: ~$0.000633 per problem
- **Chat Message**: ~$0.000375 per message
- **Audio Transcription**: $0.00 (free tier) or $0.06 per 10-minute file

### Scaling Costs
- **1,000 Users** (mixed): ~$11-24/month
- **5,000 Users** (mixed): ~$56-120/month
- **10,000 Users** (mixed): ~$112-240/month

---

# END OF DOCUMENT

**This comprehensive guide contains all information needed for:**
- Marketing materials creation
- Presentation development
- Client communications
- Tester guides
- Investor pitches
- Partnership discussions
- Technical documentation
- User education

**For NotebookLM:**
This document is optimized for NotebookLM ingestion. You can:
- Ask questions about any feature
- Generate marketing copy
- Create presentation slides
- Develop user guides
- Write blog posts
- Create social media content
- Answer client questions
- Generate sales materials

**Last Updated:** January 2025
**Version:** 2.0
**Status:** Production Ready
