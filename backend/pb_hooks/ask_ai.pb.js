/// <reference path="../pb_data/types.d.ts" />

// DD-19: finds date ideas for a question. The API key is a server environment variable, so it
// never reaches the browser or the repo. Never log it or the AI's raw response.
routerAdd(
  'POST',
  '/api/datedeck/ask',
  (e) => {
    const ai = require(`${__hooks}/ask_ai_lib.js`);

    if (!ai.isAllowed($os.getenv('ASK_AI_ALLOWED_EMAILS'), e.auth.email())) {
      return e.json(403, { message: 'The AI search is not available for this account.' });
    }

    const question = ai.cleanQuestion(e.requestInfo().body.question);
    if (!question) return e.json(400, { message: 'Tell us what you are in the mood for.' });
    if (question.length > ai.MAX_QUESTION_LENGTH) {
      return e.json(400, {
        message: `Keep your question under ${ai.MAX_QUESTION_LENGTH} characters.`,
      });
    }

    const apiKey = $os.getenv('ANTHROPIC_API_KEY');
    if (!apiKey) return e.json(503, { message: 'The AI search is not set up.' });

    const records = e.app.findRecordsByFilter('dates', '', '-created', ai.MAX_IDEAS, 0);
    if (records.length === 0) return e.json(200, { results: [] });

    if (!ai.takeRateLimit(e.app.store(), e.auth.id, Date.now())) {
      return e.json(429, { message: 'You have asked a lot. Try again later.' });
    }

    const ideas = records.map((record) => ({
      id: record.id,
      title: record.getString('title'),
      description: record.getString('description'),
      place: record.getString('place_name'),
      location: record.getString('location'),
      price_per_person: record.getFloat('price'),
      minutes: record.getInt('duration'),
      category: record.getString('category'),
    }));

    let picks;
    try {
      const apiUrl = $os.getenv('ANTHROPIC_BASE_URL') || ai.DEFAULT_API_URL;
      const response = $http.send({
        url: `${apiUrl}/v1/messages`,
        method: 'POST',
        timeout: 25,
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': ai.API_VERSION,
        },
        body: JSON.stringify(ai.buildRequestBody(question, ideas)),
      });
      if (response.statusCode !== 200) throw new Error(`AI API status ${response.statusCode}`);
      picks = ai.parsePicks(
        response.json,
        ideas.map((idea) => idea.id),
      );
    } catch (error) {
      e.app.logger().error('The AI search failed', 'error', String(error));
      return e.json(502, {
        message: 'The AI could not answer right now. Try again soon.',
      });
    }

    const results = picks.map(({ id, reason }) => {
      const record = records.find((current) => current.id === id);
      return {
        reason,
        idea: {
          id,
          collectionId: record.collection().id,
          title: record.getString('title'),
          description: record.getString('description'),
          place_name: record.getString('place_name'),
          address: record.getString('address'),
          location: record.getString('location'),
          price: record.getFloat('price'),
          duration: record.getInt('duration'),
          category: record.getString('category'),
          photo: record.getString('photo'),
        },
      };
    });

    return e.json(200, { results });
  },
  $apis.requireAuth('users'),
);

// Tells the app whether to show the search box. The check above is what actually protects the AI.
routerAdd(
  'GET',
  '/api/datedeck/ask/access',
  (e) => {
    const ai = require(`${__hooks}/ask_ai_lib.js`);
    return e.json(200, {
      allowed: ai.isAllowed($os.getenv('ASK_AI_ALLOWED_EMAILS'), e.auth.email()),
    });
  },
  $apis.requireAuth('users'),
);
