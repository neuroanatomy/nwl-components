import { reactive, inject } from 'vue';

import { fetchJSON } from '@/helpers/json.js';

const usersFound = reactive([]);

export default function useUserSearch () {
  const {userSearchURL} = inject('config');
  const fetchUsers = async (q) => {
    usersFound.splice(0, usersFound.length);
    // q encoded (3.7.2): `a&b c` was cut at the `&`; an error answer throws as fetchJSON
    const users = await fetchJSON(`${userSearchURL}${encodeURIComponent(q)}`);
    usersFound.push(...users);
  };

  return {
    usersFound,
    fetchUsers
  };
}
