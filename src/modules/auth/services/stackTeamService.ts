import axios from 'axios';

interface StackAuthHeaders {
  "X-Stack-Access-Type": string;
  "X-Stack-Project-Id": string;
  "X-Stack-Publishable-Client-Key": string;
  "X-Stack-Secret-Server-Key": string;
  "X-Stack-Access-Token"?: string;
}

function getStackAuthHeaders(accessType: string = "server", accessToken: string = ""): StackAuthHeaders {
  const headers: StackAuthHeaders = {
    "X-Stack-Access-Type": accessType,
    "X-Stack-Project-Id":
      process.env.STACK_PROJECT_ID || process.env["STACK_PROJECT_ID"] || "",
    "X-Stack-Publishable-Client-Key":
      process.env.STACK_PUBLISHABLE_CLIENT_KEY ||
      process.env["STACK_PUBLISHABLE_CLIENT_KEY"] || "",
    "X-Stack-Secret-Server-Key":
      process.env.STACK_SECRET_SERVER_KEY ||
      process.env["STACK_SECRET_SERVER_KEY"] || "",
  };
  if (accessToken) {
    headers["X-Stack-Access-Token"] = accessToken;
  }

  return headers;
}

/**
 * Add a user to a team
 * @param accessToken - Stack Auth access token
 * @param teamId - Team ID
 * @param userId - User ID to add to team
 * @returns Success status
 */
export const addUserToTeam = async (
  accessToken: string,
  teamId: string,
  userId: string
): Promise<boolean> => {
  try {
    console.log('Adding user to team:', { teamId, userId });

    const response = await axios.post(
      `https://api.stack-auth.com/api/v1/team-memberships/${teamId}/${userId}`,
      {},
      {
        headers: {
          'Content-Type': 'application/json',
          ...getStackAuthHeaders("server", accessToken),
        },
      }
    );

    console.log('Add user to team response status:', response.status);
    console.log('Add user to team response data:', JSON.stringify(response.data, null, 2));

    return true;
  } catch (error: any) {
    console.error('Failed to add user to team:', error.response?.data || error.message);
    console.error('Error response status:', error.response?.status);
    throw new Error(error.response?.data?.message || 'Failed to add user to team');
  }
};

/**
 * Remove a user from a team
 * @param accessToken - Stack Auth access token
 * @param teamId - Team ID
 * @param userId - User ID to remove from team
 * @returns Success status
 */
export const removeUserFromTeam = async (
  accessToken: string,
  teamId: string,
  userId: string
): Promise<boolean> => {
  try {
    console.log('Removing user from team:', { teamId, userId });

    const response = await axios.delete(
      `https://api.stack-auth.com/api/v1/team-memberships/${teamId}/${userId}`,
      {
        headers: {
          ...getStackAuthHeaders("server", accessToken),
        },
      }
    );

    console.log('Remove user from team response status:', response.status);
    console.log('Remove user from team response data:', JSON.stringify(response.data, null, 2));

    return true;
  } catch (error: any) {
    console.error('Failed to remove user from team:', error.response?.data || error.message);
    console.error('Error response status:', error.response?.status);
    throw new Error(error.response?.data?.message || 'Failed to remove user from team');
  }
};

/**
 * Get team members
 * @param accessToken - Stack Auth access token
 * @param teamId - Team ID
 * @returns List of team members
 */
export const getTeamMembers = async (
  accessToken: string,
  teamId: string
): Promise<any[]> => {
  try {
    console.log('Getting team members for team:', teamId);

    const response = await axios.get(
      `https://api.stack-auth.com/api/v1/team-memberships?team_id=${teamId}`,
      {
        headers: {
          'Content-Type': 'application/json',
          ...getStackAuthHeaders("server", accessToken),
        },
      }
    );

    console.log('Get team members response status:', response.status);
    console.log('Get team members response data:', JSON.stringify(response.data, null, 2));

    return response.data?.items || [];
  } catch (error: any) {
    console.error('Failed to get team members:', error.response?.data || error.message);
    console.error('Error response status:', error.response?.status);
    throw new Error(error.response?.data?.message || 'Failed to get team members');
  }
};

/**
 * Create a new team in Stack Auth
 * @param data - Team creation data
 * @param data.display_name - Team display name
 * @param data.accessToken - Stack Auth access token
 * @returns Team creation response
 */
export const createStackTeam = async (data: {
  display_name: string;
  accessToken: string;
}): Promise<{ id: string; name: string; description: string }> => {
  try {
    console.log('Creating team in Stack Auth:', { display_name: data.display_name });

    const response = await axios.post(
      `https://api.stack-auth.com/api/v1/teams`,
      {
        display_name: data.display_name,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          ...getStackAuthHeaders("server", data.accessToken),
        },
      }
    );

    console.log('Create team response status:', response.status);
    console.log('Create team response data:', JSON.stringify(response.data, null, 2));

    return {
      id: response.data.id,
      name: response.data.display_name,
      description: response.data.description || ''
    };
  } catch (error: any) {
    console.error('Failed to create team:', error.response?.data || error.message);
    console.error('Error response status:', error.response?.status);
    throw new Error(error.response?.data?.message || 'Failed to create team');
  }
};

/**
 * Get user's team memberships
 * @param accessToken - Stack Auth access token
 * @returns List of teams the user belongs to
 */
export const getUserTeamMembership = async (
  accessToken: string
): Promise<any[]> => {
  try {
    console.log('Getting user team memberships');

    const response = await axios.get(
      `https://api.stack-auth.com/api/v1/team-memberships`,
      {
        headers: {
          'Content-Type': 'application/json',
          ...getStackAuthHeaders("server", accessToken),
        },
      }
    );

    console.log('Get user team memberships response status:', response.status);
    console.log('Get user team memberships response data:', JSON.stringify(response.data, null, 2));

    return response.data?.items || [];
  } catch (error: any) {
    console.error('Failed to get user team memberships:', error.response?.data || error.message);
    console.error('Error response status:', error.response?.status);
    throw new Error(error.response?.data?.message || 'Failed to get user team memberships');
  }
}; 