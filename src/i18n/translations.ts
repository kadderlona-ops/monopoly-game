import { Language } from '../shared/types';

export interface TranslationBundle {
  brand: string;
  nav: {
    features: string;
    multiplayer: string;
    rules: string;
    playNow: string;
  };
  hero: {
    headline: string;
    subtitle: string;
    playNow: string;
    howToPlay: string;
    practiceBots: string;
    metaLine: string;
  };
  features: {
    heading: string;
    items: Array<{ title: string; desc: string }>;
  };
  howItWorks: {
    heading: string;
    steps: Array<{ title: string; desc: string }>;
  };
  footer: {
    about: string;
    rules: string;
    privacy: string;
    contact: string;
    copyright: string;
  };
  setup: {
    title: string;
    subtitle: string;
    nicknameLabel: string;
    nicknamePlaceholder: string;
    avatarLabel: string;
    tokenLabel: string;
    colorLabel: string;
    confirm: string;
    recoverNotice: string;
    backHome: string;
    nicknameError: string;
  };
  lobby: {
    title: string;
    welcome: string;
    editProfile: string;
    createRoom: string;
    roomName: string;
    maxPlayers: string;
    visibility: string;
    publicRoom: string;
    privateRoom: string;
    addBots: string;
    createBtn: string;
    joinByCode: string;
    codePlaceholder: string;
    joinBtn: string;
    quickBotMatch: string;
    publicRoomsTitle: string;
    noPublicRooms: string;
    playersCount: string;
    waiting: string;
    playing: string;
    joinTable: string;
    refresh: string;
  };
  waiting: {
    title: string;
    roomCode: string;
    copyCode: string;
    copyInvite: string;
    copied: string;
    playersTitle: string;
    hostBadge: string;
    botBadge: string;
    readyBadge: string;
    notReadyBadge: string;
    offlineBadge: string;
    toggleReady: string;
    readyUp: string;
    unready: string;
    addBot: string;
    removeBot: string;
    startGame: string;
    needTwoPlayers: string;
    needAllReady: string;
    leaveRoom: string;
  };
  game: {
    turnOf: string;
    yourTurn: string;
    rollDice: string;
    rolling: string;
    buyFor: string;
    auctionBtn: string;
    endTurn: string;
    payBail: string;
    usePardon: string;
    inDetention: string;
    turnLabel: string;
    cash: string;
    netWorth: string;
    properties: string;
    trade: string;
    build: string;
    mortgage: string;
    unmortgage: string;
    sellHouse: string;
    bankrupt: string;
    settleDebt: string;
    debtTitle: string;
    debtDesc: string;
    auctionTitle: string;
    highestBid: string;
    placeBid: string;
    passBid: string;
    noBidsYet: string;
    chatTitle: string;
    chatPlaceholder: string;
    send: string;
    activityTitle: string;
    soundSettings: string;
    masterVol: string;
    musicVol: string;
    sfxVol: string;
    muteAll: string;
    enableMusic: string;
    enableSfx: string;
    leaveMatch: string;
    tradeTitle: string;
    tradePartner: string;
    youOffer: string;
    youRequest: string;
    sendTrade: string;
    incomingTrade: string;
    accept: string;
    decline: string;
    cancel: string;
    propertyInspector: string;
    owner: string;
    unowned: string;
    mortgagedTag: string;
    price: string;
    baseRent: string;
    houseCost: string;
    mortgageVal: string;
    unmortgageCost: string;
    connected: string;
    reconnecting: string;
    quickMsgs: string[];
    chanceCardTitle: string;
    communityCardTitle: string;
    continueBtn: string;
    waitingCardConfirm: string;
    drawnByLabel: string;
    cardEffectApplied: string;
    viewLastCard: string;
    reducedMotion: string;
    reducedMotionDesc: string;
    quickRulesBtn: string;
    pardonCards: string;
    monopolyRentNote: string;
    buildingsCount: string;
    hotelBuilt: string;
    confirmBankruptTitle: string;
    confirmBankruptDesc: string;
    confirmLeaveTitle: string;
    confirmLeaveDesc: string;
    confirmBtn: string;
    guideRoll: string;
    guideRollAgain: string;
    guideInJail: string;
    guideBuy: string;
    guideCard: string;
    guideAuction: string;
    guideDebt: string;
    guideEndTurn: string;
    guideWaiting: string;
    bankruptBanner: string;
    tradeValuation: string;
    offerValueLabel: string;
    requestValueLabel: string;
    fairnessBalanced: string;
    fairnessFavorable: string;
    fairnessGenerous: string;
    completesSetBadge: string;
    lockedBuildingsTag: string;
    noTradableProps: string;
    counterOfferBtn: string;
    counterOfferTitle: string;
    sendCounterBtn: string;
    outgoingTrade: string;
    withdrawOffer: string;
    quickClear: string;
    tradeEmptyHint: string;
    exchangeSummary: string;
    tradeLockedPhase: string;
    zoomIn: string;
    zoomOut: string;
    resetCamera: string;
    rotateCamera: string;
    view3D: string;
    view2D: string;
    qualityLabel: string;
    qualityLow: string;
    qualityMedium: string;
    qualityHigh: string;
    webglFallbackNote: string;
    mobilePortfolio: string;
    mobileChat: string;
    mobileFeed: string;
    smartActionHint: string;
  };
  progression: {
    openBtn: string;
    modalTitle: string;
    localNotice: string;
    tabStats: string;
    tabAchievements: string;
    tabCustomize: string;
    gamesPlayed: string;
    gamesWon: string;
    winRate: string;
    bestNetWorth: string;
    totalEarned: string;
    fastestWin: string;
    propertiesBought: string;
    doublesRolled: string;
    unlockedLabel: string;
    lockedLabel: string;
    diceSkinsHeading: string;
    boardThemesHeading: string;
    titlesHeading: string;
    equippedBadge: string;
    equipBtn: string;
    unlockBanner: string;
    skinNames: Record<'ivory_classic' | 'royal_amethyst' | 'emerald_jade' | 'obsidian_gold', string>;
    boardNames: Record<'royal_navy' | 'emerald_club' | 'ivory_marble', string>;
    titleNames: Record<'rookie_mogul' | 'district_baron' | 'rail_tycoon' | 'imperial_magnate' | 'grand_champion', string>;
    achievements: Record<
      'first_property' | 'first_victory' | 'property_king' | 'lucky_roller' | 'millionaire' | 'comeback_master',
      { title: string; desc: string }
    >;
  };
  results: {
    victory: string;
    matchComplete: string;
    winnerLabel: string;
    rankings: string;
    finalCash: string;
    netWorth: string;
    propertiesOwned: string;
    turnsPlayed: string;
    rentCollected: string;
    playAgain: string;
    returnHome: string;
    viewStatistics: string;
    statsModalTitle: string;
    statsModalSubtitle: string;
    netWorthOverTime: string;
    propertiesOverTime: string;
    ownedTimelineMode: string;
    acquiredCumulativeMode: string;
    assetMixMode: string;
    peakNetWorth: string;
    mostProperties: string;
    topLandlord: string;
    matchActivity: string;
    durationLabel: string;
    tradesLabel: string;
    buildingsLabel: string;
    allPlayers: string;
    startLabel: string;
    startingBaseline: string;
    cashLabel: string;
    propertyValLabel: string;
    buildingValLabel: string;
    playerColumn: string;
    peakColumn: string;
    finalColumn: string;
    growthColumn: string;
    boughtColumn: string;
    rentEarnedColumn: string;
    rentPaidColumn: string;
    bankruptTag: string;
    closeModal: string;
  };
  infoModals: {
    rulesTitle: string;
    rulesBody: string[];
    aboutTitle: string;
    aboutBody: string;
    privacyTitle: string;
    privacyBody: string;
    contactTitle: string;
    contactBody: string;
    close: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationBundle> = {
  en: {
    brand: 'MONOPOLY ONLINE',
    nav: {
      features: 'Features',
      multiplayer: 'Multiplayer',
      rules: 'Rules',
      playNow: 'Play Now',
    },
    hero: {
      headline: 'ROLL THE DICE. OWN THE WORLD.',
      subtitle: 'Challenge your friends. Build your empire.',
      playNow: 'Play Now',
      howToPlay: 'How to Play',
      practiceBots: 'Solo vs AI Bots',
      metaLine: '2–6 Players · Instant Guest Play · No Account Needed',
    },
    features: {
      heading: 'Engineered for Competitive Play',
      items: [
        {
          title: 'Real-Time Multiplayer Rooms',
          desc: 'Create a private table in seconds, share an invite link, and sync every roll across devices over WebSockets.',
        },
        {
          title: 'Complete Rules & Trading',
          desc: 'Color-set monopolies, even house and hotel construction, live property auctions, mortgages, and player-to-player trades.',
        },
        {
          title: 'AI Opponents & Persistence',
          desc: 'Practice anytime against tactical AI bots or reconnect seamlessly if your browser refreshes mid-match.',
        },
      ],
    },
    howItWorks: {
      heading: 'How Multiplayer Works',
      steps: [
        {
          title: '01. Choose Your Identity',
          desc: 'Pick a nickname, portrait avatar, and token color—zero email or password required.',
        },
        {
          title: '02. Open or Join a Table',
          desc: 'Launch a private room with a 6-character code, browse open tables, or add AI bots.',
        },
        {
          title: '03. Command the Board',
          desc: 'Roll server-verified dice, acquire iconic districts, negotiate deals, and outlast every rival.',
        },
      ],
    },
    footer: {
      about: 'About',
      rules: 'Rules',
      privacy: 'Privacy',
      contact: 'Contact',
      copyright: 'MONOPOLY ONLINE · Original Digital Board Platform',
    },
    setup: {
      title: 'Player Identity',
      subtitle: 'Enter the lobby as a guest. Your session saves automatically.',
      nicknameLabel: 'Nickname',
      nicknamePlaceholder: 'e.g. GrandTycoon',
      avatarLabel: 'Select Avatar',
      tokenLabel: '3D Board Token',
      colorLabel: 'Token Color',
      confirm: 'Enter Lobby',
      recoverNotice: 'Returning guest session restored',
      backHome: 'Back to Home',
      nicknameError: 'Please enter a nickname between 2 and 20 characters.',
    },
    lobby: {
      title: 'Game Lobby',
      welcome: 'Playing as',
      editProfile: 'Edit Profile',
      createRoom: 'Create Room',
      roomName: 'Table Name',
      maxPlayers: 'Max Players',
      visibility: 'Room Access',
      publicRoom: 'Public',
      privateRoom: 'Private',
      addBots: 'AI Bots',
      createBtn: 'Create Table',
      joinByCode: 'Join by Code',
      codePlaceholder: 'Enter 6-char code',
      joinBtn: 'Join Room',
      quickBotMatch: 'Instant Solo vs Bot',
      publicRoomsTitle: 'Open Public Tables',
      noPublicRooms: 'No public tables open right now. Create one to begin!',
      playersCount: 'Players',
      waiting: 'Waiting',
      playing: 'In Progress',
      joinTable: 'Join',
      refresh: 'Refresh',
    },
    waiting: {
      title: 'Waiting Room',
      roomCode: 'Room Code',
      copyCode: 'Copy Code',
      copyInvite: 'Copy Invite URL',
      copied: 'Copied!',
      playersTitle: 'Players at Table',
      hostBadge: 'Host',
      botBadge: 'AI Bot',
      readyBadge: 'Ready',
      notReadyBadge: 'Not Ready',
      offlineBadge: 'Offline',
      toggleReady: 'Ready Status',
      readyUp: 'Mark Ready',
      unready: 'Cancel Ready',
      addBot: '+ Add AI Bot',
      removeBot: 'Remove Bot',
      startGame: 'Start Match',
      needTwoPlayers: 'Need at least 2 players to start',
      needAllReady: 'Waiting for all players to ready up',
      leaveRoom: 'Leave Room',
    },
    game: {
      turnOf: 'Current Turn',
      yourTurn: 'Your Turn',
      rollDice: 'Roll Dice',
      rolling: 'Rolling...',
      buyFor: 'Buy for',
      auctionBtn: 'Auction',
      endTurn: 'End Turn',
      payBail: 'Pay $50 Bail',
      usePardon: 'Use Pardon Card',
      inDetention: 'In Detention',
      turnLabel: 'Turn',
      cash: 'Cash',
      netWorth: 'Net Worth',
      properties: 'Properties',
      trade: 'Trade',
      build: 'Build',
      mortgage: 'Mortgage',
      unmortgage: 'Unmortgage',
      sellHouse: 'Sell Building',
      bankrupt: 'Declare Bankruptcy',
      settleDebt: 'Pay Debt',
      debtTitle: 'Settle Outstanding Debt',
      debtDesc: 'Raise cash by selling buildings or mortgaging properties, or declare bankruptcy.',
      auctionTitle: 'Live Property Auction',
      highestBid: 'Highest Bid',
      placeBid: 'Bid',
      passBid: 'Pass',
      noBidsYet: 'No bids placed yet',
      chatTitle: 'Table Chat',
      chatPlaceholder: 'Send a message...',
      send: 'Send',
      activityTitle: 'Activity Feed',
      soundSettings: 'Audio Controls',
      masterVol: 'Master Volume',
      musicVol: 'Music Volume',
      sfxVol: 'Effects Volume',
      muteAll: 'Mute All',
      enableMusic: 'Ambient Soundtrack',
      enableSfx: 'Sound Effects',
      leaveMatch: 'Exit Table',
      tradeTitle: 'Propose Trade',
      tradePartner: 'Select Player',
      youOffer: 'You Offer',
      youRequest: 'You Request',
      sendTrade: 'Send Offer',
      incomingTrade: 'Trade Offer Received',
      accept: 'Accept',
      decline: 'Decline',
      cancel: 'Cancel',
      propertyInspector: 'Property Deed',
      owner: 'Owner',
      unowned: 'Available from Bank',
      mortgagedTag: 'Mortgaged',
      price: 'Purchase Price',
      baseRent: 'Base Rent',
      houseCost: 'Building Cost',
      mortgageVal: 'Mortgage Value',
      unmortgageCost: 'Unmortgage Cost',
      connected: 'Live',
      reconnecting: 'Reconnecting...',
      quickMsgs: ['Good luck!', 'Nice roll!', 'Let’s trade!', 'Well played!'],
      chanceCardTitle: 'CHANCE · FORTUNE',
      communityCardTitle: 'COMMUNITY CHEST · TREASURY',
      continueBtn: 'Continue',
      waitingCardConfirm: 'Waiting for',
      drawnByLabel: 'Drawn by',
      cardEffectApplied: 'Effect Applied',
      viewLastCard: 'View card',
      reducedMotion: 'Simplified Animations',
      reducedMotionDesc: 'Reduce 3D flips and motion effects for smoother mobile battery life.',
      quickRulesBtn: 'Rules',
      pardonCards: 'Pardon Cards',
      monopolyRentNote: 'Full color set doubles base rent & unlocks building',
      buildingsCount: 'Houses Built',
      hotelBuilt: 'Grand Hotel Built',
      confirmBankruptTitle: 'Confirm Bankruptcy?',
      confirmBankruptDesc: 'This will eliminate you from the match and transfer your remaining assets. Are you sure?',
      confirmLeaveTitle: 'Leave Active Match?',
      confirmLeaveDesc: 'The match is still running. You can return with your saved session, or exit to the lobby.',
      confirmBtn: 'Confirm',
      guideRoll: 'Your turn! Click Roll Dice to move around the board.',
      guideRollAgain: 'Doubles! Roll again for your bonus turn.',
      guideInJail: 'In Detention: roll doubles, pay $50 bail, or use a Pardon Card.',
      guideBuy: 'Unowned space! Buy it for your empire or send it to live auction.',
      guideCard: 'Read the drawn card and click Continue to apply its effect.',
      guideAuction: 'Live auction! Bid higher or Pass to drop out.',
      guideDebt: 'Raise cash by selling buildings/mortgaging, or declare bankruptcy.',
      guideEndTurn: 'Manage buildings or trades, then click End Turn to pass the dice.',
      guideWaiting: 'is taking their turn...',
      bankruptBanner: 'went bankrupt!',
      tradeValuation: 'Deal Balance',
      offerValueLabel: 'Your Offer',
      requestValueLabel: 'Requested',
      fairnessBalanced: 'Balanced Deal',
      fairnessFavorable: 'Favorable to You',
      fairnessGenerous: 'Generous Offer',
      completesSetBadge: 'Completes Set!',
      lockedBuildingsTag: 'Has Buildings',
      noTradableProps: 'No properties owned yet.',
      counterOfferBtn: 'Counter-Offer',
      counterOfferTitle: 'Counter-Offer Negotiation',
      sendCounterBtn: 'Send Counter-Offer',
      outgoingTrade: 'Outgoing Offer',
      withdrawOffer: 'Withdraw',
      quickClear: 'Clear',
      tradeEmptyHint: 'Select at least one property, Pardon card, or cash amount to send an offer.',
      exchangeSummary: 'Live Exchange Preview',
      tradeLockedPhase: 'Finish the active auction or debt settlement before sending a trade.',
      zoomIn: 'Zoom In',
      zoomOut: 'Zoom Out',
      resetCamera: 'Reset View',
      rotateCamera: 'Rotate 90°',
      view3D: '3D Board',
      view2D: '2D Classic',
      qualityLabel: 'Graphics',
      qualityLow: 'Low',
      qualityMedium: 'Medium',
      qualityHigh: 'High',
      webglFallbackNote: '3D graphics unavailable on this device — using 2D Tabletop view.',
      mobilePortfolio: 'Players & Deeds',
      mobileChat: 'Chat',
      mobileFeed: 'Feed',
      smartActionHint: 'Tap any board tile to inspect rent, build houses, or mortgage.',
    },
    progression: {
      openBtn: 'Career & Skins',
      modalTitle: 'Tycoon Career & Vault',
      localNotice: 'Stats, achievements, and unlocks are saved locally in this guest browser.',
      tabStats: 'Career Stats',
      tabAchievements: 'Achievements',
      tabCustomize: 'Customize',
      gamesPlayed: 'Matches Played',
      gamesWon: 'Victories',
      winRate: 'Win Rate',
      bestNetWorth: 'Best Net Worth',
      totalEarned: 'Total Earnings',
      fastestWin: 'Fastest Win',
      propertiesBought: 'Properties Bought',
      doublesRolled: 'Doubles Rolled',
      unlockedLabel: 'Unlocked',
      lockedLabel: 'Locked',
      diceSkinsHeading: '3D Dice Finishes',
      boardThemesHeading: '3D Board Editions',
      titlesHeading: 'Player Titles',
      equippedBadge: 'Equipped',
      equipBtn: 'Equip',
      unlockBanner: 'Achievement Unlocked!',
      skinNames: {
        ivory_classic: 'Classic Ivory',
        royal_amethyst: 'Royal Amethyst',
        emerald_jade: 'Emerald Jade',
        obsidian_gold: 'Obsidian Gold',
      },
      boardNames: {
        royal_navy: 'Midnight Royal',
        emerald_club: 'Emerald Club',
        ivory_marble: 'Ivory Marble',
      },
      titleNames: {
        rookie_mogul: 'Rising Broker',
        district_baron: 'District Baron',
        rail_tycoon: 'Railroad Tycoon',
        imperial_magnate: 'Imperial Magnate',
        grand_champion: 'Grand Champion',
      },
      achievements: {
        first_property: { title: 'First Property', desc: 'Acquire your first deed on the board.' },
        lucky_roller: { title: 'Lucky Roller', desc: 'Roll 3 career doubles across matches.' },
        first_victory: { title: 'First Victory', desc: 'Win a match against rivals or AI.' },
        property_king: { title: 'Property King', desc: 'Own 8 or more properties in a single match.' },
        millionaire: { title: 'Millionaire', desc: 'Reach $3,500+ total net worth in a match.' },
        comeback_master: { title: 'Comeback Master', desc: 'Win a match after dropping below $600 net worth.' },
      },
    },
    results: {
      victory: 'Empire Secured',
      matchComplete: 'Match Complete',
      winnerLabel: 'Grand Winner',
      rankings: 'Final Standings',
      finalCash: 'Final Cash',
      netWorth: 'Net Worth',
      propertiesOwned: 'Properties',
      turnsPlayed: 'Turns',
      rentCollected: 'Rent Earned',
      playAgain: 'Play Again',
      returnHome: 'Return to Home',
      viewStatistics: 'Match Statistics',
      statsModalTitle: 'Match Statistics Summary',
      statsModalSubtitle: 'Net worth trajectory and property acquisitions across every turn',
      netWorthOverTime: 'Net Worth Growth Over Time',
      propertiesOverTime: 'Property Acquisitions Over Time',
      ownedTimelineMode: 'Owned',
      acquiredCumulativeMode: 'Bought',
      assetMixMode: 'Asset Mix',
      peakNetWorth: 'Peak Net Worth',
      mostProperties: 'Top Portfolio',
      topLandlord: 'Top Landlord',
      matchActivity: 'Match Activity',
      durationLabel: 'Duration',
      tradesLabel: 'Trades',
      buildingsLabel: 'Built',
      allPlayers: 'All Players',
      startLabel: 'Start',
      startingBaseline: 'Baseline $1,500',
      cashLabel: 'Cash',
      propertyValLabel: 'Properties',
      buildingValLabel: 'Buildings',
      playerColumn: 'Player',
      peakColumn: 'Peak',
      finalColumn: 'Final',
      growthColumn: 'Growth',
      boughtColumn: 'Bought',
      rentEarnedColumn: 'Rent +',
      rentPaidColumn: 'Rent -',
      bankruptTag: 'Bankrupt',
      closeModal: 'Close',
    },
    infoModals: {
      rulesTitle: 'Official Table Rules',
      rulesBody: [
        'Each player begins with $1,500 on GO. Passing or landing on GO awards $200.',
        'Land on unowned districts, rail lines, or utilities to buy them at face value—or send them to an immediate live auction.',
        'Own every property in a color group to double base rent and unlock even house & hotel construction (up to 4 houses, then 1 hotel).',
        'Rolling doubles grants an extra turn—but three consecutive doubles sends you straight to Detention.',
        'When facing debt beyond your cash balance, sell buildings or mortgage properties to stay solvent. The last solvent player wins!',
      ],
      aboutTitle: 'About MONOPOLY ONLINE',
      aboutBody:
        'MONOPOLY ONLINE is an independent, server-authoritative digital board-game platform built for instant play with friends worldwide—featuring zero registration, real-time WebSocket synchronization, persistent rooms, and tactical AI opponents.',
      privacyTitle: 'Privacy & Guest Sessions',
      privacyBody:
        'No email address, password, or personal account is ever collected. Your anonymous guest ID and session token are stored locally in your browser so you can recover active tables on refresh.',
      contactTitle: 'Support & Feedback',
      contactBody:
        'Need help with a room or tournament rule? Share your room code with your table host or contact platform support at support@monopoly-online.example.',
      close: 'Close',
    },
  },
  fr: {
    brand: 'MONOPOLY ONLINE',
    nav: {
      features: 'Atouts',
      multiplayer: 'Multijoueur',
      rules: 'Règles',
      playNow: 'Jouer',
    },
    hero: {
      headline: 'LANCEZ LES DÉS. CONQUÉREZ LE MONDE.',
      subtitle: 'Défiez vos amis. Bâtissez votre empire.',
      playNow: 'Jouer Maintenant',
      howToPlay: 'Comment Jouer',
      practiceBots: 'Solo contre IA',
      metaLine: '2–6 Joueurs · Accès Invité Instantané · Sans Inscription',
    },
    features: {
      heading: 'Conçu pour la Compétition',
      items: [
        {
          title: 'Salons Multijoueurs en Temps Réel',
          desc: 'Créez une table privée en quelques secondes, partagez un lien d’invitation et jouez en direct sur tout appareil.',
        },
        {
          title: 'Règles Complètes & Échanges',
          desc: 'Monopoles de couleur, construction équilibrée de maisons et hôtels, enchères en direct, hypothèques et échanges.',
        },
        {
          title: 'Bots IA & Persistance',
          desc: 'Entraînez-vous contre des bots tactiques ou reprenez votre partie sans perte après un rafraîchissement.',
        },
      ],
    },
    howItWorks: {
      heading: 'Comment Fonctionne le Multijoueur',
      steps: [
        {
          title: '01. Choisissez Votre Profil',
          desc: 'Sélectionnez un pseudo, un avatar et une couleur de pion—sans email ni mot de passe.',
        },
        {
          title: '02. Créez ou Rejoignez une Table',
          desc: 'Ouvrez un salon privé avec un code à 6 caractères, parcourez les tables publiques ou ajoutez des bots.',
        },
        {
          title: '03. Dominez le Plateau',
          desc: 'Lancez des dés vérifiés par le serveur, achetez des quartiers et surpassez vos adversaires.',
        },
      ],
    },
    footer: {
      about: 'À propos',
      rules: 'Règles',
      privacy: 'Confidentialité',
      contact: 'Contact',
      copyright: 'MONOPOLY ONLINE · Plateforme de Jeu de Plateau',
    },
    setup: {
      title: 'Identité du Joueur',
      subtitle: 'Accédez au salon en invité. Votre session est sauvegardée automatiquement.',
      nicknameLabel: 'Pseudo',
      nicknamePlaceholder: 'ex. GrandStratège',
      avatarLabel: 'Choisir un Avatar',
      tokenLabel: 'Pion 3D sur le Plateau',
      colorLabel: 'Couleur du Pion',
      confirm: 'Entrer dans le Salon',
      recoverNotice: 'Session invité précédente restaurée',
      backHome: 'Retour à l’accueil',
      nicknameError: 'Veuillez saisir un pseudo entre 2 et 20 caractères.',
    },
    lobby: {
      title: 'Salon de Jeu',
      welcome: 'Connecté en tant que',
      editProfile: 'Modifier Profil',
      createRoom: 'Créer un Salon',
      roomName: 'Nom de la Table',
      maxPlayers: 'Joueurs Max',
      visibility: 'Accès',
      publicRoom: 'Public',
      privateRoom: 'Privé',
      addBots: 'Bots IA',
      createBtn: 'Créer la Table',
      joinByCode: 'Rejoindre par Code',
      codePlaceholder: 'Code à 6 caractères',
      joinBtn: 'Rejoindre',
      quickBotMatch: 'Partie Rapide vs Bot',
      publicRoomsTitle: 'Tables Publiques Ouvertes',
      noPublicRooms: 'Aucune table publique ouverte. Créez-en une pour commencer !',
      playersCount: 'Joueurs',
      waiting: 'En attente',
      playing: 'En cours',
      joinTable: 'Rejoindre',
      refresh: 'Actualiser',
    },
    waiting: {
      title: 'Salle d’Attente',
      roomCode: 'Code du Salon',
      copyCode: 'Copier le Code',
      copyInvite: 'Copier le Lien',
      copied: 'Copié !',
      playersTitle: 'Joueurs à Table',
      hostBadge: 'Hôte',
      botBadge: 'Bot IA',
      readyBadge: 'Prêt',
      notReadyBadge: 'En attente',
      offlineBadge: 'Hors ligne',
      toggleReady: 'Statut Prêt',
      readyUp: 'Je suis Prêt',
      unready: 'Annuler Prêt',
      addBot: '+ Ajouter un Bot IA',
      removeBot: 'Retirer Bot',
      startGame: 'Lancer la Partie',
      needTwoPlayers: 'Minimum 2 joueurs requis pour démarrer',
      needAllReady: 'En attente que tous les joueurs soient prêts',
      leaveRoom: 'Quitter le Salon',
    },
    game: {
      turnOf: 'Tour Actuel',
      yourTurn: 'Votre Tour',
      rollDice: 'Lancer les Dés',
      rolling: 'Lancement...',
      buyFor: 'Acheter pour',
      auctionBtn: 'Enchérir',
      endTurn: 'Fin du Tour',
      payBail: 'Payer $50',
      usePardon: 'Carte Grâce',
      inDetention: 'En Détention',
      turnLabel: 'Tour',
      cash: 'Solde',
      netWorth: 'Patrimoine',
      properties: 'Propriétés',
      trade: 'Échanger',
      build: 'Construire',
      mortgage: 'Hypothéquer',
      unmortgage: 'Lever Hypothèque',
      sellHouse: 'Vendre Bâtiment',
      bankrupt: 'Déclarer Faillite',
      settleDebt: 'Régler Dette',
      debtTitle: 'Règlement de Dette',
      debtDesc: 'Vendez des bâtiments ou hypothéquez des propriétés pour couvrir la dette, ou déclarez faillite.',
      auctionTitle: 'Enchère en Direct',
      highestBid: 'Meilleure Offre',
      placeBid: 'Enchérir',
      passBid: 'Passer',
      noBidsYet: 'Aucune offre pour l’instant',
      chatTitle: 'Discussion',
      chatPlaceholder: 'Écrire un message...',
      send: 'Envoyer',
      activityTitle: 'Journal d’Activité',
      soundSettings: 'Paramètres Audio',
      masterVol: 'Volume Principal',
      musicVol: 'Musique',
      sfxVol: 'Effets Sonores',
      muteAll: 'Tout Couper',
      enableMusic: 'Musique d’Ambiance',
      enableSfx: 'Effets Sonores',
      leaveMatch: 'Quitter',
      tradeTitle: 'Proposer un Échange',
      tradePartner: 'Partenaire',
      youOffer: 'Vous Offrez',
      youRequest: 'Vous Demandez',
      sendTrade: 'Envoyer l’Offre',
      incomingTrade: 'Offre d’Échange Reçue',
      accept: 'Accepter',
      decline: 'Refuser',
      cancel: 'Annuler',
      propertyInspector: 'Titre de Propriété',
      owner: 'Propriétaire',
      unowned: 'Disponible à la Banque',
      mortgagedTag: 'Hypothéquée',
      price: 'Prix d’Achat',
      baseRent: 'Loyer de Base',
      houseCost: 'Coût Construction',
      mortgageVal: 'Valeur Hypothèque',
      unmortgageCost: 'Coût de Levée',
      connected: 'En ligne',
      reconnecting: 'Reconnexion...',
      quickMsgs: ['Bonne chance !', 'Beau lancer !', 'On échange ?', 'Bien joué !'],
      chanceCardTitle: 'CHANCE · FORTUNE',
      communityCardTitle: 'CAISSE DE COMMUNAUTÉ',
      continueBtn: 'Continuer',
      waitingCardConfirm: 'En attente de',
      drawnByLabel: 'Tirée par',
      cardEffectApplied: 'Effet appliqué',
      viewLastCard: 'Voir la carte',
      reducedMotion: 'Animations Simplifiées',
      reducedMotionDesc: 'Réduit les effets 3D pour plus de fluidité sur mobile.',
      quickRulesBtn: 'Règles',
      pardonCards: 'Cartes Grâce',
      monopolyRentNote: 'Posséder toute la couleur double le loyer de base et débloque les constructions',
      buildingsCount: 'Maisons construites',
      hotelBuilt: 'Grand Hôtel construit',
      confirmBankruptTitle: 'Confirmer la Faillite ?',
      confirmBankruptDesc: 'Vous serez éliminé de la partie et vos biens seront transférés. Continuer ?',
      confirmLeaveTitle: 'Quitter la Partie ?',
      confirmLeaveDesc: 'La partie est en cours. Souhaitez-vous vraiment quitter la table ?',
      confirmBtn: 'Confirmer',
      guideRoll: 'À vous de jouer ! Lancez les dés pour avancer.',
      guideRollAgain: 'Double ! Relancez les dés pour votre tour bonus.',
      guideInJail: 'En Détention : faites un double, payez $50 ou utilisez une Carte Grâce.',
      guideBuy: 'Terrain libre ! Achetez-le ou lancez une enchère.',
      guideCard: 'Lisez la carte et cliquez sur Continuer pour appliquer son effet.',
      guideAuction: 'Enchère en cours ! Enchérissez ou passez.',
      guideDebt: 'Vendez des bâtiments / hypothéquez pour payer, ou déclarez faillite.',
      guideEndTurn: 'Construisez ou négociez, puis cliquez sur Fin du Tour.',
      guideWaiting: 'joue son tour...',
      bankruptBanner: 'a fait faillite !',
      tradeValuation: 'Équilibre de l’Offre',
      offerValueLabel: 'Votre Offre',
      requestValueLabel: 'Demandé',
      fairnessBalanced: 'Offre Équilibrée',
      fairnessFavorable: 'À Votre Avantage',
      fairnessGenerous: 'Offre Généreuse',
      completesSetBadge: 'Complète le Groupe !',
      lockedBuildingsTag: 'Constructions',
      noTradableProps: 'Aucune propriété possédée.',
      counterOfferBtn: 'Contre-Offre',
      counterOfferTitle: 'Négocier une Contre-Offre',
      sendCounterBtn: 'Envoyer Contre-Offre',
      outgoingTrade: 'Offre Envoyée',
      withdrawOffer: 'Retirer',
      quickClear: 'Effacer',
      tradeEmptyHint: 'Ajoutez au moins une propriété, une carte Grâce ou un montant.',
      exchangeSummary: 'Aperçu de l’Échange',
      tradeLockedPhase: 'Terminez l’enchère ou la dette avant de proposer un échange.',
      zoomIn: 'Zoom +',
      zoomOut: 'Zoom -',
      resetCamera: 'Réinitialiser',
      rotateCamera: 'Pivoter 90°',
      view3D: 'Vue 3D',
      view2D: 'Vue 2D',
      qualityLabel: 'Qualité',
      qualityLow: 'Basse',
      qualityMedium: 'Moyenne',
      qualityHigh: 'Élevée',
      webglFallbackNote: '3D indisponible sur cet appareil — affichage plateau 2D activé.',
      mobilePortfolio: 'Joueurs & Biens',
      mobileChat: 'Chat',
      mobileFeed: 'Journal',
      smartActionHint: 'Touchez une case pour inspecter le loyer, construire ou hypothéquer.',
    },
    progression: {
      openBtn: 'Carrière & Styles',
      modalTitle: 'Carrière & Coffre du Magnat',
      localNotice: 'Les statistiques, succès et styles sont sauvegardés localement dans ce navigateur.',
      tabStats: 'Statistiques',
      tabAchievements: 'Succès',
      tabCustomize: 'Personnaliser',
      gamesPlayed: 'Parties Jouées',
      gamesWon: 'Victoires',
      winRate: 'Taux de Victoire',
      bestNetWorth: 'Meilleur Patrimoine',
      totalEarned: 'Gains Cumulés',
      fastestWin: 'Victoire la Plus Rapide',
      propertiesBought: 'Terrains Achetés',
      doublesRolled: 'Doubles Obtenus',
      unlockedLabel: 'Débloqué',
      lockedLabel: 'Verrouillé',
      diceSkinsHeading: 'Finitions des Dés 3D',
      boardThemesHeading: 'Éditions du Plateau 3D',
      titlesHeading: 'Titres de Joueur',
      equippedBadge: 'Équipé',
      equipBtn: 'Équiper',
      unlockBanner: 'Succès Débloqué !',
      skinNames: {
        ivory_classic: 'Ivoire Classique',
        royal_amethyst: 'Améthyste Royale',
        emerald_jade: 'Jade Émeraude',
        obsidian_gold: 'Obsidienne & Or',
      },
      boardNames: {
        royal_navy: 'Marine Royal',
        emerald_club: 'Club Émeraude',
        ivory_marble: 'Marbre Ivoire',
      },
      titleNames: {
        rookie_mogul: 'Courtier Émergent',
        district_baron: 'Baron de Quartier',
        rail_tycoon: 'Magnat du Rail',
        imperial_magnate: 'Magnat Impérial',
        grand_champion: 'Grand Champion',
      },
      achievements: {
        first_property: { title: 'Premier Terrain', desc: 'Acquérir votre première propriété sur le plateau.' },
        lucky_roller: { title: 'Roi des Doubles', desc: 'Réaliser 3 doubles au fil de vos parties.' },
        first_victory: { title: 'Première Victoire', desc: 'Remporter une partie contre des rivaux ou l’IA.' },
        property_king: { title: 'Roi de l’Immobilier', desc: 'Posséder 8 propriétés ou plus dans une partie.' },
        millionaire: { title: 'Millionnaire', desc: 'Atteindre $3,500+ de patrimoine net.' },
        comeback_master: { title: 'Maître du Retour', desc: 'Gagner après être tombé sous $600 de patrimoine.' },
      },
    },
    results: {
      victory: 'Empire Conquis',
      matchComplete: 'Partie Terminée',
      winnerLabel: 'Grand Vainqueur',
      rankings: 'Classement Final',
      finalCash: 'Solde Final',
      netWorth: 'Patrimoine',
      propertiesOwned: 'Propriétés',
      turnsPlayed: 'Tours',
      rentCollected: 'Loyers Perçus',
      playAgain: 'Rejouer',
      returnHome: 'Accueil',
      viewStatistics: 'Statistiques',
      statsModalTitle: 'Bilan Statistique du Match',
      statsModalSubtitle: 'Évolution du patrimoine et acquisitions immobilières tour par tour',
      netWorthOverTime: 'Croissance du Patrimoine',
      propertiesOverTime: 'Acquisitions de Propriétés',
      ownedTimelineMode: 'Possédées',
      acquiredCumulativeMode: 'Achetées',
      assetMixMode: 'Actifs Finaux',
      peakNetWorth: 'Patrimoine Max',
      mostProperties: 'Plus Grand Empire',
      topLandlord: 'Meilleur Bailleur',
      matchActivity: 'Activité du Match',
      durationLabel: 'Durée',
      tradesLabel: 'Échanges',
      buildingsLabel: 'Bâtiments',
      allPlayers: 'Tous',
      startLabel: 'Départ',
      startingBaseline: 'Base $1,500',
      cashLabel: 'Espèces',
      propertyValLabel: 'Terrains',
      buildingValLabel: 'Bâtiments',
      playerColumn: 'Joueur',
      peakColumn: 'Max',
      finalColumn: 'Final',
      growthColumn: 'Évolution',
      boughtColumn: 'Achetées',
      rentEarnedColumn: 'Loyers +',
      rentPaidColumn: 'Loyers -',
      bankruptTag: 'Faillite',
      closeModal: 'Fermer',
    },
    infoModals: {
      rulesTitle: 'Règles Officielles',
      rulesBody: [
        'Chaque joueur débute avec $1,500 sur DÉPART. Passer ou s’arrêter sur DÉPART rapporte $200.',
        'Achetez les quartiers, rails et services libres, ou lancez une enchère ouverte à tous.',
        'Posséder tout un groupe de couleur double le loyer de base et permet de construire maisons et hôtels.',
        'Faire un double offre un tour supplémentaire—mais 3 doubles consécutifs mènent en Détention.',
        'En cas de dette, vendez des bâtiments ou hypothéquez pour éviter la faillite. Le dernier joueur solvable gagne !',
      ],
      aboutTitle: 'À propos de MONOPOLY ONLINE',
      aboutBody:
        'MONOPOLY ONLINE est une plateforme de jeu multijoueur en temps réel conçue pour jouer instantanément entre amis sans inscription, avec synchronisation serveur et bots IA.',
      privacyTitle: 'Confidentialité & Sessions',
      privacyBody:
        'Aucun email ni mot de passe requis. Votre identifiant invité est stocké localement pour permettre la reconnexion aux parties actives.',
      contactTitle: 'Support',
      contactBody: 'Pour toute assistance, contactez support@monopoly-online.example.',
      close: 'Fermer',
    },
  },
  ar: {
    brand: 'مونوبولي أونلاين',
    nav: {
      features: 'المزايا',
      multiplayer: 'اللعب الجماعي',
      rules: 'القوانين',
      playNow: 'العب الآن',
    },
    hero: {
      headline: 'ارمِ النرد. امتلك العالم.',
      subtitle: 'تحدَّ أصدقاءك. ابنِ إمبراطوريتك.',
      playNow: 'العب الآن',
      howToPlay: 'طريقة اللعب',
      practiceBots: 'لعب فردي ضد الذكاء الاصطناعي',
      metaLine: '2–6 لاعبين · دخول فوري كضيف · بدون تسجيل حساب',
    },
    features: {
      heading: 'مصممة للتنافس الحقيقي',
      items: [
        {
          title: 'غرف لعب جماعي فورية',
          desc: 'أنشئ غرفة خاصة في ثوانٍ، وشارك رابط الدعوة مع أصدقائك لتلعبوا معاً في الوقت الحقيقي.',
        },
        {
          title: 'قوانين متكاملة وتبادل الصفقات',
          desc: 'احتكار المجموعات اللونية، بناء المنازل والفنادق بالتساوي، مزادات مباشرة، رهن عقاري وتبادل بين اللاعبين.',
        },
        {
          title: 'منافسو الذكاء الاصطناعي وحفظ التقدم',
          desc: 'تدرّب في أي وقت ضد خصوم ذكاء اصطناعي أو أعد الاتصال فوراً إذا أعدت تحميل الصفحة.',
        },
      ],
    },
    howItWorks: {
      heading: 'كيف يعمل اللعب الجماعي',
      steps: [
        {
          title: '01. اختر هويتك',
          desc: 'اختر اسماً مستعاراً وصورة رمزية ولوناً لقطعتك دون بريد إلكتروني أو كلمة مرور.',
        },
        {
          title: '02. أنشئ أو انضم لغرفة',
          desc: 'افتح طاولة خاصة برمز من 6 أحرف، أو استعرض الطاولات العامة، أو أضف لاعبي ذكاء اصطناعي.',
        },
        {
          title: '03. سيطر على الرقعة',
          desc: 'ارمِ النرد الموثق من الخادم، واشترِ الأحياء الشهيرة، وتفاوض على الصفقات للفوز.',
        },
      ],
    },
    footer: {
      about: 'حول اللعبة',
      rules: 'القوانين',
      privacy: 'الخصوصية',
      contact: 'تواصل معنا',
      copyright: 'مونوبولي أونلاين · منصة ألعاب اللوح الرقمية',
    },
    setup: {
      title: 'إعداد اللاعب',
      subtitle: 'ادخل إلى الساحة كضيف. يتم حفظ جلستك تلقائياً.',
      nicknameLabel: 'الاسم المستعار',
      nicknamePlaceholder: 'مثال: الإمبراطور',
      avatarLabel: 'اختر الصورة الرمزية',
      tokenLabel: 'القطعة ثلاثية الأبعاد',
      colorLabel: 'لون القطعة',
      confirm: 'دخول الساحة',
      recoverNotice: 'تمت استعادة جلسة الضيف السابقة',
      backHome: 'العودة للرئيسية',
      nicknameError: 'يرجى إدخال اسم بين 2 و 20 حرفاً.',
    },
    lobby: {
      title: 'ساحة اللعب',
      welcome: 'تلعب باسم',
      editProfile: 'تعديل الملف',
      createRoom: 'إنشاء غرفة',
      roomName: 'اسم الطاولة',
      maxPlayers: 'الحد الأقصى للاعبين',
      visibility: 'نوع الغرفة',
      publicRoom: 'عامة',
      privateRoom: 'خاصة',
      addBots: 'لاعبو الذكاء الاصطناعي',
      createBtn: 'إنشاء الطاولة',
      joinByCode: 'الانضمام برمز',
      codePlaceholder: 'أدخل رمز الغرفة',
      joinBtn: 'انضمام',
      quickBotMatch: 'مباراة سريعة ضد روبوت',
      publicRoomsTitle: 'الطاولات العامة المتاحة',
      noPublicRooms: 'لا توجد طاولات عامة حالياً. أنشئ واحدة لتبدأ!',
      playersCount: 'اللاعبون',
      waiting: 'في الانتظار',
      playing: 'جارية',
      joinTable: 'انضمام',
      refresh: 'تحديث',
    },
    waiting: {
      title: 'غرفة الانتظار',
      roomCode: 'رمز الغرفة',
      copyCode: 'نسخ الرمز',
      copyInvite: 'نسخ رابط الدعوة',
      copied: 'تم النسخ!',
      playersTitle: 'اللاعبون على الطاولة',
      hostBadge: 'المضيف',
      botBadge: 'ذكاء اصطناعي',
      readyBadge: 'جاهز',
      notReadyBadge: 'غير جاهز',
      offlineBadge: 'غير متصل',
      toggleReady: 'حالة الجاهزية',
      readyUp: 'تأكيد الجاهزية',
      unready: 'إلغاء الجاهزية',
      addBot: '+ إضافة روبوت',
      removeBot: 'إزالة روبوت',
      startGame: 'بدء المباراة',
      needTwoPlayers: 'يتطلب لاعبين على الأقل للبدء',
      needAllReady: 'بانتظار جاهزية جميع اللاعبين',
      leaveRoom: 'مغادرة الغرفة',
    },
    game: {
      turnOf: 'الدور الحالي',
      yourTurn: 'دورك الآن',
      rollDice: 'رمي النرد',
      rolling: 'جاري الرمي...',
      buyFor: 'شراء مقابل',
      auctionBtn: 'طرح للمزاد',
      endTurn: 'إنهاء الدور',
      payBail: 'دفع كفالة $50',
      usePardon: 'استخدام بطاقة العفو',
      inDetention: 'في السجن',
      turnLabel: 'الدور',
      cash: 'الرصيد',
      netWorth: 'صافي الثروة',
      properties: 'الممتلكات',
      trade: 'تبادل',
      build: 'بناء',
      mortgage: 'رهن',
      unmortgage: 'فك الرهن',
      sellHouse: 'بيع مبنى',
      bankrupt: 'إعلان الإفلاس',
      settleDebt: 'سداد الدين',
      debtTitle: 'تسوية الدين المستحق',
      debtDesc: 'اجمع السيولة عبر بيع المباني أو رهن العقارات، أو أعلن إفلاسك.',
      auctionTitle: 'مزاد عقاري مباشر',
      highestBid: 'أعلى عرض',
      placeBid: 'مزايدة',
      passBid: 'انسحاب',
      noBidsYet: 'لا توجد عروض بعد',
      chatTitle: 'محادثة الطاولة',
      chatPlaceholder: 'اكتب رسالة...',
      send: 'إرسال',
      activityTitle: 'سجل الأحداث',
      soundSettings: 'إعدادات الصوت',
      masterVol: 'الصوت الرئيسي',
      musicVol: 'الموسيقى',
      sfxVol: 'المؤثرات الصوتية',
      muteAll: 'كتم الكل',
      enableMusic: 'موسيقى هادئة',
      enableSfx: 'المؤثرات الصوتية',
      leaveMatch: 'مغادرة الطاولة',
      tradeTitle: 'عرض صفقة تبادل',
      tradePartner: 'اختر اللاعب',
      youOffer: 'عرضك',
      youRequest: 'طلبك',
      sendTrade: 'إرسال العرض',
      incomingTrade: 'عرض تبادل وارد',
      accept: 'قبول',
      decline: 'رفض',
      cancel: 'إلغاء',
      propertyInspector: 'صك العقار',
      owner: 'المالك',
      unowned: 'متاح للشراء من البنك',
      mortgagedTag: 'مرهون',
      price: 'سعر الشراء',
      baseRent: 'الإيجار الأساسي',
      houseCost: 'تكلفة البناء',
      mortgageVal: 'قيمة الرهن',
      unmortgageCost: 'تكلفة فك الرهن',
      connected: 'متصل',
      reconnecting: 'جاري إعادة الاتصال...',
      quickMsgs: ['حظاً موفقاً!', 'رمية رائعة!', 'ما رأيك بصفقة؟', 'لعب ممتاز!'],
      chanceCardTitle: 'بطاقة الحظ · تشانس',
      communityCardTitle: 'صندوق الخزينة · المجتمع',
      continueBtn: 'متابعة',
      waitingCardConfirm: 'بانتظار متابعة',
      drawnByLabel: 'سحبها',
      cardEffectApplied: 'تم تطبيق التأثير',
      viewLastCard: 'عرض البطاقة',
      reducedMotion: 'تقليل الحركة والتأثيرات',
      reducedMotionDesc: 'تبسيط الحركات ثلاثية الأبعاد لأداء أسرع على الجوال.',
      quickRulesBtn: 'القوانين',
      pardonCards: 'بطاقات العفو',
      monopolyRentNote: 'امتلاك كامل المجموعة اللونية يضاعف الإيجار الأساسي ويتيح البناء',
      buildingsCount: 'المنازل المبنية',
      hotelBuilt: 'تم بناء فندق فخم',
      confirmBankruptTitle: 'تأكيد إعلان الإفلاس؟',
      confirmBankruptDesc: 'سيؤدي ذلك إلى خروجك من المباراة ونقل ممتلكاتك المتبقية. هل أنت متأكد؟',
      confirmLeaveTitle: 'مغادرة المباراة الجارية؟',
      confirmLeaveDesc: 'المباراة لا تزال جارية. هل تريد المغادرة والعودة للساحة؟',
      confirmBtn: 'تأكيد',
      guideRoll: 'دورك الآن! اضغط رمي النرد للتحرك على اللوحة.',
      guideRollAgain: 'رقم مزدوج! ارمِ النرد مجدداً لدور إضافي.',
      guideInJail: 'في السجن: ارمِ رقماً مزدوجاً أو ادفع $50 أو استخدم بطاقة العفو.',
      guideBuy: 'عقار متاح! اشترِه لبناء إمبراطوريتك أو اطرحه للمزاد.',
      guideCard: 'اقرأ تعليمات البطاقة واضغط متابعة لتنفيذ أثرها.',
      guideAuction: 'مزاد مباشر! زايد الآن أو انسحب.',
      guideDebt: 'وفّر السيولة ببيع المباني أو الرهن، أو أعلن الإفلاس.',
      guideEndTurn: 'أدر مبانيّك وصفقاتك ثم اضغط إنهاء الدور.',
      guideWaiting: 'يلعب دوره الآن...',
      bankruptBanner: 'أعلن إفلاسه!',
      tradeValuation: 'توازن الصفقة',
      offerValueLabel: 'قيمة عرضك',
      requestValueLabel: 'القيمة المطلوبة',
      fairnessBalanced: 'صفقة متوازنة',
      fairnessFavorable: 'لصالحك',
      fairnessGenerous: 'عرض سخي',
      completesSetBadge: 'يكمل المجموعة!',
      lockedBuildingsTag: 'بها مبانٍ',
      noTradableProps: 'لا توجد ممتلكات مملوكة بعد.',
      counterOfferBtn: 'عرض مضاد',
      counterOfferTitle: 'تفاوض على عرض مضاد',
      sendCounterBtn: 'إرسال العرض المضاد',
      outgoingTrade: 'عرض مرسل',
      withdrawOffer: 'سحب العرض',
      quickClear: 'تصفير',
      tradeEmptyHint: 'اختر عقاراً واحداً أو بطاقة عفو أو مبلغاً مالياً على الأقل.',
      exchangeSummary: 'معاينة التبادل المباشر',
      tradeLockedPhase: 'أنهِ المزاد أو تسوية الدين أولاً قبل إرسال صفقة.',
      zoomIn: 'تكبير',
      zoomOut: 'تصغير',
      resetCamera: 'إعادة الضبط',
      rotateCamera: 'تدوير 90°',
      view3D: 'لوحة 3D',
      view2D: 'لوحة 2D',
      qualityLabel: 'الجودة',
      qualityLow: 'منخفضة',
      qualityMedium: 'متوسطة',
      qualityHigh: 'عالية',
      webglFallbackNote: 'الرسوم ثلاثية الأبعاد غير متاحة — تم تفعيل اللوحة الثنائية.',
      mobilePortfolio: 'اللاعبون والعقارات',
      mobileChat: 'الدردشة',
      mobileFeed: 'الأحداث',
      smartActionHint: 'اضغط على أي خانة لفحص الإيجار أو البناء أو الرهن.',
    },
    progression: {
      openBtn: 'المسيرة والمظهر',
      modalTitle: 'مسيرة التاجر وخزنة المكافآت',
      localNotice: 'يتم حفظ الإحصائيات والإنجازات والتخصيصات محلياً على متصفحك كضيف.',
      tabStats: 'الإحصائيات',
      tabAchievements: 'الإنجازات',
      tabCustomize: 'التخصيص',
      gamesPlayed: 'المباريات',
      gamesWon: 'الانتصارات',
      winRate: 'نسبة الفوز',
      bestNetWorth: 'أعلى ثروة',
      totalEarned: 'إجمالي الأرباح',
      fastestWin: 'أسرع فوز',
      propertiesBought: 'العقارات المشتراة',
      doublesRolled: 'مرات الدوبل',
      unlockedLabel: 'مفتوح',
      lockedLabel: 'مغلق',
      diceSkinsHeading: 'أشكال النرد ثلاثي الأبعاد',
      boardThemesHeading: 'تصاميم اللوحة ثلاثية الأبعاد',
      titlesHeading: 'الألقاب',
      equippedBadge: 'مُفعّل',
      equipBtn: 'تفعيل',
      unlockBanner: 'تم فتح إنجاز جديد!',
      skinNames: {
        ivory_classic: 'عاج كلاسيكي',
        royal_amethyst: 'جمشت ملكي',
        emerald_jade: 'زمرد يشمي',
        obsidian_gold: 'سبج وذهب',
      },
      boardNames: {
        royal_navy: 'كحلي ملكي',
        emerald_club: 'نادي الزمرد',
        ivory_marble: 'رخام عاجي',
      },
      titleNames: {
        rookie_mogul: 'وسيط صاعد',
        district_baron: 'بارون الأحياء',
        rail_tycoon: 'قطب السكك',
        imperial_magnate: 'إمبراطور المال',
        grand_champion: 'البطل الأعظم',
      },
      achievements: {
        first_property: { title: 'أول عقار', desc: 'اشترِ أول عقار لك على اللوحة.' },
        lucky_roller: { title: 'محظوظ النرد', desc: 'احصل على رقمين متماثلين 3 مرات.' },
        first_victory: { title: 'النصر الأول', desc: 'فُز بمباراة ضد المنافسين أو الذكاء الاصطناعي.' },
        property_king: { title: 'ملك العقارات', desc: 'امتلك 8 عقارات أو أكثر في مباراة واحدة.' },
        millionaire: { title: 'مليونير', desc: 'حقق صافي ثروة $3,500+ في مباراة.' },
        comeback_master: { title: 'سيد العودة', desc: 'فُز بمباراة بعد هبوط ثروتك تحت $600.' },
      },
    },
    results: {
      victory: 'تم حسم الإمبراطورية',
      matchComplete: 'انتهت المباراة',
      winnerLabel: 'الفائز الكبير',
      rankings: 'الترتيب النهائي',
      finalCash: 'الرصيد النهائي',
      netWorth: 'صافي الثروة',
      propertiesOwned: 'العقارات',
      turnsPlayed: 'الأدوار',
      rentCollected: 'الإيجارات المحصلة',
      playAgain: 'العب مجدداً',
      returnHome: 'العودة للرئيسية',
      viewStatistics: 'إحصائيات المباراة',
      statsModalTitle: 'ملخص وتحليلات المباراة',
      statsModalSubtitle: 'نمو صافي الثروة والاستحواذ على العقارات عبر كل دور',
      netWorthOverTime: 'نمو صافي الثروة عبر الزمن',
      propertiesOverTime: 'الاستحواذ على العقارات عبر الزمن',
      ownedTimelineMode: 'المملوكة',
      acquiredCumulativeMode: 'المشتراة',
      assetMixMode: 'توزيع الأصول',
      peakNetWorth: 'أعلى ثروة',
      mostProperties: 'أكبر محفظة',
      topLandlord: 'أعلى محصّل إيجار',
      matchActivity: 'نشاط المباراة',
      durationLabel: 'المدة',
      tradesLabel: 'الصفقات',
      buildingsLabel: 'المباني',
      allPlayers: 'الجميع',
      startLabel: 'البداية',
      startingBaseline: 'الأساس $1,500',
      cashLabel: 'السيولة',
      propertyValLabel: 'العقارات',
      buildingValLabel: 'المباني',
      playerColumn: 'اللاعب',
      peakColumn: 'الذروة',
      finalColumn: 'النهائي',
      growthColumn: 'النمو',
      boughtColumn: 'المشتراة',
      rentEarnedColumn: 'إيجار +',
      rentPaidColumn: 'إيجار -',
      bankruptTag: 'مفلس',
      closeModal: 'إغلاق',
    },
    infoModals: {
      rulesTitle: 'القوانين الرسمية للطاولة',
      rulesBody: [
        'يبدأ كل لاعب برصيد $1,500 عند خانة الانطلاق. يمنح المرور أو الوقوف على الانطلاق $200.',
        'عند الوقوف على عقار غير مملوك يمكنك شراؤه بالسعر المعلن أو طرحه في مزاد مباشر.',
        'امتلاك كامل المجموعة اللونية يضاعف الإيجار الأساسي ويتيح بناء المنازل والفنادق بالتساوي.',
        'الحصول على رقمين متماثلين يمنحك دوراً إضافياً، لكن 3 مرات متتالية تنقلك للسجن.',
        'عند تراكم الديون يمكنك بيع المباني أو رهن العقارات. آخر لاعب غير مفلس يفوز بالمباراة!',
      ],
      aboutTitle: 'حول مونوبولي أونلاين',
      aboutBody:
        'منصة ألعاب لوحية رقمية جماعية تتيح اللعب الفوري مع الأصدقاء حول العالم دون تسجيل، مع مزامنة فورية عبر الخادم وخصوم ذكاء اصطناعي.',
      privacyTitle: 'الخصوصية وجلسات الضيوف',
      privacyBody:
        'لا نطلب أي بريد إلكتروني أو كلمة مرور. يتم حفظ معرف الضيف محلياً لاستعادة طاولتك عند إعادة تحميل الصفحة.',
      contactTitle: 'الدعم والتواصل',
      contactBody: 'للمساعدة أو الاقتراحات تواصل عبر support@monopoly-online.example.',
      close: 'إغلاق',
    },
  },
};
