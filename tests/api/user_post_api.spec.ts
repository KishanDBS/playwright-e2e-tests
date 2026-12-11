// validate the POST request to create a new user and validate the response status is 201 and the response body contains the created user details.
// The API endpoint is https://reqres.in/api/users and the request header should include x-api-key with value free_user_3N9YnRbW7T3fL3Pa6zaVlB79Dh2
import { test, expect } from '@playwright/test';

test.describe('API Testing', () => {

    test('POST Request Test', async ({ request }) => {
        const response = await request.post('https://reqres.in/api/users', {
            headers: {
                'x-api-key': 'free_user_3N9YnRbW7T3fL3Pa6zaVlB79Dh2'
            },
            data: {
                name: 'Kishan',
                job: 'leader'
            }
        });

        expect(response.status()).toBe(201);
        const responseBody = await response.json();
        console.log(JSON.stringify(responseBody));
        expect(responseBody).toMatchObject({
            name: 'Kishan',
            job: 'leader'
        });
    });
});
