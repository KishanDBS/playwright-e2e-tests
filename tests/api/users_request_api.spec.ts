
//// validate the GET request response status is 200 and get the user detail from the response body.

import { expect, test } from '@playwright/test';


test.describe('API Testing', () => {

  test('GET Request Test', async ({ request }) => {
    const response = await request.get('https://reqres.in/api/users?page=2', {
      headers: {
        'x-api-key': 'free_user_3N9YnRbW7T3fL3Pa6zaVlB79Dh2'
      }
    });

    expect(response.status()).toBe(200);
    const responseBody = await response.json();
    console.log(JSON.stringify(responseBody));
  });
});