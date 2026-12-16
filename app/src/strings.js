// All user-facing text lives here so other languages can be added later (SRS §10).
// Placeholder screens keep their developer notes inline; move text here as each screen is built.

const strings = {
  appName: 'BrainQuest Kids',
  tagline: 'Learn by adventuring in the Realm of Lumina',

  auth: {
    createAccount: 'Create parent account',
    logIn: 'Log in',
    signUpTitle: 'Create your account',
    logInTitle: 'Welcome back',
    forParents: 'For parents',
    signUpIntro:
      'Your account lets you set up profiles for your children and see their progress. Children never need a password.',
    name: 'Your name',
    email: 'Email',
    password: 'Password',
    passwordHint: 'At least 8 characters',
    adultConfirm: 'I am a parent or guardian, 18 or older',
    consent: 'I agree to the Privacy Policy and Terms of Use',
    consentNote:
      'We only ask for your name and email. For children we store a display name, an avatar, their grade and their learning progress. No ads, no tracking.',
    creatingAccount: 'Creating account…',
    loggingIn: 'Logging in…',
    noAccount: 'New here? Create an account',
    haveAccount: 'Already have an account? Log in',
    errors: {
      nameRequired: 'Enter your name.',
      emailInvalid: 'Enter a valid email address.',
      passwordShort: 'Use at least 8 characters.',
      passwordRequired: 'Enter your password.',
      adultRequired: 'Please confirm you are 18 or older.',
      consentRequired: 'Please accept the Privacy Policy and Terms to continue.',
      emailTaken: 'An account with this email already exists. Try logging in instead.',
    },
  },

  errors: {
    offline: "Can't reach BrainQuest right now. Check your internet connection and try again.",
    rateLimited: 'Too many tries. Please wait a few minutes and try again.',
    generic: 'Something went wrong. Please try again.',
  },

  profiles: {
    whoIsPlaying: "Who's playing?",
    addChild: 'Add child',
    addFirstChild: 'Add your first child',
    emptyIntro: "Add a profile for each child. They'll pick theirs here to start playing.",
    parents: 'Parents',
    editChild: 'Edit child',
    newChild: 'New child',
    lastPlayed: 'Last played',
    playAs: (name) => `Play as ${name}`,
    loading: 'Loading profiles…',
    loadFailed: "Couldn't load the profiles.",
    retry: 'Try again',
    limitReached: 'You have 5 children, the most one account can have.',
    // C2 form
    name: 'Name',
    nameHint: 'A first name or nickname. Up to 20 letters.',
    avatar: 'Avatar',
    grade: 'School grade',
    gradeHint: 'Lessons for grades 1 and 2 are ready now; more grades are on the way.',
    gradeLabel: (g) => `Grade ${g}`,
    save: 'Save',
    saving: 'Saving…',
    create: 'Add child',
    deleteChild: (name) => `Delete ${name}`,
    deleteConfirm: (name) =>
      `Delete ${name} and all of their progress, coins and items? This can't be undone.`,
    deleteYes: 'Yes, delete',
    deleting: 'Deleting…',
    cancel: 'Cancel',
    notFound: "This profile doesn't exist any more.",
    errors: {
      nameRequired: 'Enter a name.',
      nameLetters: 'Use letters only: a first name or a nickname.',
      avatarRequired: 'Pick an avatar.',
      gradeRequired: 'Pick a grade.',
    },
  },

  gate: {
    title: 'Grown-ups only',
    intro: 'Ask a grown-up to answer this question.',
    prompt: (q) => `Type the answer to ${q}`,
    answerLabel: 'Your answer',
    empty: 'empty',
    wrong: (left) => (left === 1 ? 'Not quite. 1 try left.' : `Not quite. ${left} tries left.`),
    check: 'Check',
    cancel: 'Cancel',
    delete: 'Delete',
    clear: 'Clear',
  },

  child: {
    worlds: 'Choose a world',
    quests: 'Quests',
    shop: 'Shop',
    wardrobe: 'Wardrobe',
    trophies: 'Trophies',
    settings: 'Settings',
    start: 'Start',
    back: 'Back',
    switchPlayer: 'Switch player',
  },

  parent: {
    home: 'Parent area',
    report: 'Progress report',
    account: 'Account',
    logOut: 'Log out',
    loggingOut: 'Logging out…',
    loggedInAs: 'Logged in as',
    children: 'Children',
    edit: 'Edit',
  },
};

export default strings;
