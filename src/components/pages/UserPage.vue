<template>
  <Wrapper>
    <Header>
      <span class="title">{{ user[usernameField] }}</span>
    </Header>
    <main>
      <TwoCols>
        <template #side>
          <div id="userImage">
            <img
              alt="user avatar"
              :src="user.avatarURL"
            >
          </div>

          <div id="userDescription">
            <h1>{{ user.name }}</h1>
            <h2>{{ user[usernameField] }}</h2>
            <p>Joined {{ new Date(user.joined).toDateString() }}</p>
            <slot name="side" />
          </div>
        </template>

        <template #content>
          <slot name="content" />
        </template>
      </TwoCols>
    </main>
    <Footer />
  </Wrapper>
</template>
<script setup>
import { inject } from 'vue';

import Footer from '@/components/layout/Footer.vue';
import Header from '@/components/layout/Header.vue';
import TwoCols from '@/components/layout/TwoCols.vue';
import Wrapper from '@/components/layout/Wrapper.vue';


const { usernameField } = inject('config');
defineProps({
  user: {
    type: Object,
    required: true
  }
});
</script>

<style scoped>
/* TwoCols stacks the side column on narrow windows: without a limit the
   avatar grows to the window's width */
#userImage {
  align-self: center;
  flex-shrink: 0;
  width: 100%;
  max-width: 200px;
}

#userImage img {
  width: 100%;
}
</style>
