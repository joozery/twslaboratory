"use client";

import { Button, Flex, Heading, Text } from "@radix-ui/themes";

/** Shown when the database cannot be reached, among other things */
export default function ErrorPage() {
  return (
    <Flex direction="column" align="center" justify="center" gap="3" p="5" minHeight="100dvh">
      <Heading as="h1" size="5">
        เปิดข้อมูลไม่ได้
      </Heading>
      <Text as="p" color="gray" align="center">
        ระบบเชื่อมต่อฐานข้อมูลไม่ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง
      </Text>
      <Button size="3" onClick={() => location.reload()}>
        ลองใหม่
      </Button>
    </Flex>
  );
}
