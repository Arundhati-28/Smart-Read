chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {


  if (message.type === "SMARTREAD_LOOKUP_SYNONYMS") {
    const word = encodeURIComponent(message.word);

    fetch(
      `https://api.datamuse.com/words?rel_syn=${word}&max=6`
    )
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Synonym lookup failed");
        }

        const data = await response.json();

        const synonyms = data
          .map((item) => item.word)
          .filter(Boolean);

        console.log("Synonyms found:", synonyms);

        sendResponse({
          success: synonyms.length > 0,
          synonyms
        });
      })
      .catch((error) => {
        console.error("Synonym lookup failed:", error);

        sendResponse({
          success: false,
          synonyms: []
        });
      });

    return true;
  }


  if (message.type !== "SMARTREAD_LOOKUP_DEFINITION") {
    return;
  }

  const word = encodeURIComponent(message.word);
  let responded = false;

  function respondOnce(result) {
    if (responded) return;

    responded = true;
    sendResponse(result);
  }


  fetch(
    `https://api.dictionaryapi.dev/api/v2/entries/en/${word}`
  )
    .then(async (response) => {
      if (!response.ok) {
        throw new Error("Dictionary API failed");
      }

      const data = await response.json();

      if (!data?.[0]?.meanings?.length) {
        throw new Error("No Dictionary API definition");
      }

      console.log("Definition found using Dictionary API");

      respondOnce({
        success: true,
        data
      });
    })
    .catch(() => {});


  fetch(
    `https://api.datamuse.com/words?sp=${word}&md=d&max=1`
  )
    .then(async (response) => {
      if (!response.ok) {
        throw new Error("Datamuse failed");
      }

      const data = await response.json();
      const definition = data[0]?.defs?.[0];

      if (!definition) {
        throw new Error("No Datamuse definition");
      }

      console.log("Definition found using Datamuse");

      respondOnce({
        success: true,
        data: [
          {
            meanings: [
              {
                partOfSpeech: "",
                definitions: [
                  {
                    definition: definition.replace(/^[a-z]+\t/, "")
                  }
                ]
              }
            ]
          }
        ]
      });
    })
    .catch(() => {});


  fetch(
    `https://en.wiktionary.org/api/rest_v1/page/definition/${word}`
  )
    .then(async (response) => {
      if (!response.ok) {
        throw new Error("Wiktionary failed");
      }

      const data = await response.json();

      const englishEntries = data?.en || [];

      const definitions = englishEntries
        .flatMap((entry) =>
          (entry.definitions || []).map((item) => ({
            partOfSpeech: entry.partOfSpeech || "",
            definition: item.definition
          }))
        )
        .filter((item) => item.definition)
        .slice(0, 3);

      if (!definitions.length) {
        throw new Error("No Wiktionary definition");
      }

      console.log("Definition found using Wiktionary");

      respondOnce({
        success: true,
        data: [
          {
            meanings: definitions.map((item) => ({
              partOfSpeech: item.partOfSpeech,
              definitions: [
                {
                  definition: item.definition.replace(/<[^>]*>/g, "")
                }
              ]
            }))
          }
        ]
      });
    })
    .catch(() => {});


  setTimeout(() => {
    if (!responded) {
      responded = true;

      sendResponse({
        success: false
      });
    }
  }, 5000);


  return true;
});