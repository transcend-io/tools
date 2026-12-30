import type { Logger } from '@transcend-io/utils';
import { GraphQLClient } from 'graphql-request';

import { makeGraphQLRequest } from '../api/makeGraphQLRequest.js';
import { DETERMINE_LOGIN_METHOD, ASSUME_ROLE, LOGIN } from './gqls/auth.js';
import { buildCookieHeader } from './sessionCookies.js';

export interface OrganizationPreview {
  /** Name of organization */
  name: string;
  /** Id of organization */
  id: string;
  /** uri of organization */
  uri: string;
  /** ID of parent organization */
  parentOrganizationId?: string;
}

export interface UserRole {
  /** ID of role */
  id: string;
  /** Related organization */
  organization: OrganizationPreview;
}

/**
 * Log in as a user
 *
 * @param client - GraphQL client
 * @param options - Options
 * @returns Cookie and roles
 */
export async function loginUser(
  client: GraphQLClient,
  options: {
    /** Email of user */
    email: string;
    /** Password of user */
    password: string;
    /** Logger instance */
    logger?: Logger;
  },
): Promise<{
  /** `Cookie` header value to be used to make subsequent requests */
  loginCookie: string;
  /** Roles of the user  */
  roles: UserRole[];
}> {
  const { email, password, logger } = options;

  const {
    determineLoginMethod: { loginMethod },
  } = await makeGraphQLRequest<{
    /** Determine login method */
    determineLoginMethod: {
      /** Login method info */
      loginMethod: {
        /** Email being logged in */
        email: string;
        /** Sombra public key */
        sombraPublicKey: string;
      };
    };
  }>(client, DETERMINE_LOGIN_METHOD, {
    variables: { email },
    logger,
  });

  const res = await client.rawRequest<{
    /** Login */
    login: {
      /** User */
      user: {
        /** Roles of user */
        roles: UserRole[];
      };
    };
  }>(LOGIN, {
    email,
    password,
    publicKey: loginMethod.sombraPublicKey,
  });
  const {
    login: { user },
  } = res.data;

  // Get login cookie from response
  const loginCookie = buildCookieHeader(res.headers.get('set-cookie'));
  if (!loginCookie.includes('laravel')) {
    throw new Error('Failed to get login cookie in response');
  }

  return {
    roles: user.roles,
    loginCookie,
  };
}

/**
 * Assume role for user into another organization
 *
 * The backend starts a new session for the role, so requests made after this
 * call must send the returned cookie.
 *
 * @param client - GraphQL client
 * @param options - Options
 * @returns Cookie for the assumed role
 */
export async function assumeRole(
  client: GraphQLClient,
  options: {
    /** Email of user */
    email: string;
    /** Role of user assuming into */
    roleId: string;
    /** `Cookie` header value of the current session, to keep cookies the backend does not replace */
    loginCookie?: string;
    /** Logger instance */
    logger?: Logger;
  },
): Promise<{
  /** `Cookie` header value to be used to make subsequent requests */
  loginCookie: string;
}> {
  const { email, roleId, loginCookie, logger } = options;

  const {
    determineLoginMethod: { loginMethod },
  } = await makeGraphQLRequest<{
    /** Determine login method */
    determineLoginMethod: {
      /** Login method info */
      loginMethod: {
        /** Email being logged in */
        email: string;
        /** Sombra public key */
        sombraPublicKey: string;
      };
    };
  }>(client, DETERMINE_LOGIN_METHOD, {
    variables: { email, userId: roleId },
    logger,
  });

  const res = await client.rawRequest<{
    /** Assume role */
    assumeRole: {
      /** Mutation ID */
      clientMutationId: string;
    };
  }>(ASSUME_ROLE, {
    id: roleId,
    publicKey: loginMethod.sombraPublicKey,
  });

  return { loginCookie: buildCookieHeader(res.headers.get('set-cookie'), loginCookie) };
}
