const data = $input.all().map(i => ({ range: i.json.logRange, values: [[i.json.note]] }));
return [{ json: { body: { valueInputOption: 'USER_ENTERED', data } } }];
