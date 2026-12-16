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
    parents: 'Parents',
    editChild: 'Edit child',
    newChild: 'New child',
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
  },
};

export default strings;
